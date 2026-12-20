<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mutations', function (Blueprint $table): void {
            if (! Schema::hasColumn('mutations', 'responsible_person_name')) {
                $table->string('responsible_person_name', 255)->nullable()->after('user_id');
            }

            if (! Schema::hasColumn('mutations', 'receiver_name')) {
                $table->string('receiver_name', 255)->nullable()->after('responsible_person_name');
            }
        });
    }

    public function down(): void
    {
        Schema::table('mutations', function (Blueprint $table): void {
            $columns = array_values(array_filter(
                ['responsible_person_name', 'receiver_name'],
                fn (string $column) => Schema::hasColumn('mutations', $column)
            ));

            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });
    }
};
