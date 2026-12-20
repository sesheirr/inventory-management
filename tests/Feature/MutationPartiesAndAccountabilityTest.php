<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Mutation;
use App\Models\Product;
use App\Models\Room;
use App\Models\User;
use App\Models\WebhookEndpoint;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MutationPartiesAndAccountabilityTest extends TestCase
{
    use RefreshDatabase;

    private function seedCatalog(): array
    {
        $category = Category::create(['name' => 'Perangkat Jaringan']);
        $roomA = Room::create(['name' => 'Ruang Server', 'code' => 'SRV-01']);
        $roomB = Room::create(['name' => 'Command Center', 'code' => 'CC-02']);
        $product = Product::create([
            'name' => 'MikroTik CCR2004',
            'kode_barang' => 'BRG-CCR2004',
            'barcode' => 'INV-CCR2004',
            'category_id' => $category->id,
            'room_id' => $roomA->id,
            'stock' => 10,
            'status' => 'active',
        ]);

        return [$product, $roomA, $roomB];
    }

    public function test_create_form_exposes_manual_responsible_and_receiver_inputs(): void
    {
        $user = User::factory()->create(['role' => User::ROLE_USER, 'name' => 'Staf Pengaju Test']);
        [$product] = $this->seedCatalog();

        $this->actingAs($user)
            ->get(route('mutations.create', ['product_id' => $product->id]))
            ->assertOk()
            ->assertSee('name="responsible_person_name"', false)
            ->assertSee('name="receiver_name"', false)
            ->assertSee('Penanggung Jawab')
            ->assertSee('Penerima Barang')
            ->assertSee('Staf Pengaju Test');

        $this->actingAs($user)
            ->get(route('products.show', $product))
            ->assertOk()
            ->assertSee('name="responsible_person_name"', false)
            ->assertSee('name="receiver_name"', false);
    }

    public function test_admin_can_create_mutation_with_manual_parties_and_see_all_four_actors_everywhere(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN, 'name' => 'Admin Pemberi Izin']);
        [$product, $roomA, $roomB] = $this->seedCatalog();

        $this->actingAs($admin)
            ->post(route('mutations.store'), [
                'product_id' => $product->id,
                'type' => 'pindah_ruang',
                'from_room_id' => $roomA->id,
                'to_room_id' => $roomB->id,
                'quantity' => 2,
                'mutation_date' => now()->toDateString(),
                'responsible_person_name' => 'Budi Santoso',
                'receiver_name' => 'Andi Wijaya Non-Akun',
                'note' => 'Pemindahan ke Command Center',
            ])
            ->assertRedirect(route('mutations.index'))
            ->assertSessionHas('success');

        $mutation = Mutation::firstOrFail();
        $this->assertSame('approved', $mutation->status);
        $this->assertSame($admin->id, $mutation->user_id);
        $this->assertSame($admin->id, $mutation->approved_by);
        $this->assertSame('Budi Santoso', $mutation->responsible_person_name);
        $this->assertSame('Andi Wijaya Non-Akun', $mutation->receiver_name);

        // Index page shows all 4 actors
        $this->actingAs($admin)
            ->get(route('mutations.index'))
            ->assertOk()
            ->assertSee('Admin Pemberi Izin')
            ->assertSee('Budi Santoso')
            ->assertSee('Andi Wijaya Non-Akun');

        // Detail page shows all 4 actors + Edit PJ/Penerima button
        $this->actingAs($admin)
            ->get(route('mutations.show', $mutation))
            ->assertOk()
            ->assertSee('Pengaju')
            ->assertSee('Diizinkan Oleh')
            ->assertSee('Penanggung Jawab')
            ->assertSee('Penerima Barang')
            ->assertSee('Admin Pemberi Izin')
            ->assertSee('Budi Santoso')
            ->assertSee('Andi Wijaya Non-Akun')
            ->assertSee('id="editPartiesBtn"', false);

        // PDF report shows all 4 actors
        $this->actingAs($admin)
            ->get(route('mutations.export.pdf'))
            ->assertOk()
            ->assertSee('Diajukan Oleh')
            ->assertSee('Diizinkan Oleh')
            ->assertSee('Penanggung Jawab')
            ->assertSee('Penerima')
            ->assertSee('Admin Pemberi Izin')
            ->assertSee('Budi Santoso')
            ->assertSee('Andi Wijaya Non-Akun');

        // Product show history displays actors
        $this->actingAs($admin)
            ->get(route('products.show', $product))
            ->assertOk()
            ->assertSee('PJ: Budi Santoso')
            ->assertSee('Penerima: Andi Wijaya Non-Akun');
    }

    public function test_admin_can_set_receiver_and_responsible_person_during_approval_and_webhook_receives_them(): void
    {
        $operator = User::factory()->create(['role' => User::ROLE_USER, 'name' => 'Rina Pengaju']);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN, 'name' => 'Dedi Admin']);
        [$product] = $this->seedCatalog();

        WebhookEndpoint::create([
            'name' => 'Audit Endpoint',
            'target_url' => 'https://audit.example.test/hook',
            'secret' => 'test-secret-123',
            'events' => ['mutation.approved'],
            'is_active' => true,
            'created_by' => $admin->id,
        ]);

        Http::fake([
            'audit.example.test/*' => Http::response(['ok' => true], 200),
        ]);

        // Regular user submits mutation without receiver_name
        $this->actingAs($operator)
            ->post(route('mutations.store'), [
                'product_id' => $product->id,
                'type' => 'keluar',
                'quantity' => 1,
                'mutation_date' => now()->toDateString(),
                'responsible_person_name' => 'Dina PJ Awal',
                'note' => 'Kebutuhan lapangan',
            ])
            ->assertRedirect(route('mutations.index'));

        $mutation = Mutation::firstOrFail();
        $this->assertSame('pending', $mutation->status);
        $this->assertNull($mutation->receiver_name);
        $this->assertSame('Dina PJ Awal', $mutation->responsible_person_name);

        // Regular user does NOT see admin edit button and cannot call parties update route
        $this->actingAs($operator)
            ->get(route('mutations.show', $mutation))
            ->assertOk()
            ->assertDontSee('id="editPartiesBtn"', false);

        $this->actingAs($operator)
            ->patch(route('mutations.parties.update', $mutation), [
                'receiver_name' => 'Unauthorized',
            ])
            ->assertForbidden();

        // Admin approves and manually inputs receiver_name at approval time
        $this->actingAs($admin)
            ->patch(route('mutations.approve', $mutation), [
                'responsible_person_name' => 'Dina PJ Final',
                'receiver_name' => 'Pak Hendra (Lapangan)',
            ])
            ->assertRedirect(route('mutations.index'))
            ->assertSessionHas('success');

        $mutation->refresh();
        $this->assertSame('approved', $mutation->status);
        $this->assertSame($admin->id, $mutation->approved_by);
        $this->assertSame('Dina PJ Final', $mutation->responsible_person_name);
        $this->assertSame('Pak Hendra (Lapangan)', $mutation->receiver_name);

        Http::assertSent(function ($request) {
            $body = $request->data();

            return ($body['data']['responsible_person_name'] ?? null) === 'Dina PJ Final'
                && ($body['data']['receiver_name'] ?? null) === 'Pak Hendra (Lapangan)';
        });

        // Detail shows all 4 distinct parties
        $this->actingAs($operator)
            ->get(route('mutations.show', $mutation))
            ->assertOk()
            ->assertSee('Rina Pengaju')
            ->assertSee('Dedi Admin')
            ->assertSee('Dina PJ Final')
            ->assertSee('Pak Hendra (Lapangan)');
    }

    public function test_admin_approve_without_party_fields_preserves_existing_values(): void
    {
        $operator = User::factory()->create(['role' => User::ROLE_USER]);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        [$product] = $this->seedCatalog();

        $mutation = Mutation::create([
            'product_id' => $product->id,
            'user_id' => $operator->id,
            'responsible_person_name' => 'Sari PJ',
            'receiver_name' => 'Tono Penerima',
            'type' => 'keluar',
            'quantity' => 1,
            'mutation_date' => now()->toDateString(),
            'status' => 'pending',
        ]);

        $this->actingAs($admin)
            ->patch(route('mutations.approve', $mutation))
            ->assertRedirect(route('mutations.index'));

        $mutation->refresh();
        $this->assertSame('approved', $mutation->status);
        $this->assertSame('Sari PJ', $mutation->responsible_person_name);
        $this->assertSame('Tono Penerima', $mutation->receiver_name);
    }

    public function test_admin_can_update_parties_after_approval_and_search_matches_all_party_fields(): void
    {
        $operator = User::factory()->create(['role' => User::ROLE_USER, 'name' => 'Eko Operator']);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN, 'name' => 'Fajar Approver']);
        [$product] = $this->seedCatalog();

        $mutation = Mutation::create([
            'product_id' => $product->id,
            'user_id' => $operator->id,
            'type' => 'masuk',
            'quantity' => 2,
            'mutation_date' => now()->toDateString(),
            'status' => 'approved',
            'approved_by' => $admin->id,
            'approved_at' => now(),
        ]);

        $this->actingAs($admin)
            ->from(route('mutations.show', $mutation))
            ->patch(route('mutations.parties.update', $mutation), [
                'responsible_person_name' => 'Gita Penanggungjawab',
                'receiver_name' => 'Hadi Penerima Lokasi',
            ])
            ->assertRedirect(route('mutations.show', $mutation))
            ->assertSessionHas('success');

        $mutation->refresh();
        $this->assertSame('Gita Penanggungjawab', $mutation->responsible_person_name);
        $this->assertSame('Hadi Penerima Lokasi', $mutation->receiver_name);

        $this->assertDatabaseHas('activity_logs', [
            'action' => 'updated',
            'subject_type' => 'Mutation',
            'subject_id' => $mutation->id,
        ]);
        $this->assertTrue(
            ActivityLog::where('description', 'like', '%Hadi Penerima Lokasi%')->exists()
        );

        // Search by receiver name, responsible person, requester, and approver
        $this->actingAs($admin)->get(route('mutations.index', ['search' => 'Hadi Penerima']))
            ->assertOk()->assertSee('MikroTik CCR2004');
        $this->actingAs($admin)->get(route('mutations.index', ['search' => 'Gita Penanggungjawab']))
            ->assertOk()->assertSee('MikroTik CCR2004');
        $this->actingAs($admin)->get(route('mutations.index', ['search' => 'Fajar Approver']))
            ->assertOk()->assertSee('MikroTik CCR2004');
        $this->actingAs($admin)->get(route('mutations.index', ['search' => 'Eko Operator']))
            ->assertOk()->assertSee('MikroTik CCR2004');

        // Validation rejects strings longer than 255 characters
        $this->actingAs($admin)
            ->patch(route('mutations.parties.update', $mutation), [
                'receiver_name' => str_repeat('a', 256),
                'responsible_person_name' => str_repeat('b', 256),
            ])
            ->assertSessionHasErrors(['receiver_name', 'responsible_person_name']);

        // Inertia v2 endpoints include the new fields + relations
        $this->actingAs($admin)
            ->get(route('mutations.show', ['mutation' => $mutation, 'v2' => 1]))
            ->assertOk()
            ->assertSee('Gita Penanggungjawab')
            ->assertSee('Hadi Penerima Lokasi')
            ->assertSee('Eko Operator')
            ->assertSee('Fajar Approver');
    }
}
