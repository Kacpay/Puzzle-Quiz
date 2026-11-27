from alembic import op
import sqlalchemy as sa

revision = "0003_best_points"
down_revision = "0002_user_sessions"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Zachowujemy najwyższy wynik, a przy remisie najwcześniejszy zapis i potem najniższy identyfikator.
    op.execute(sa.text("""
        DELETE FROM points_entries WHERE id IN (
          SELECT id FROM (
            SELECT id, ROW_NUMBER() OVER (
              PARTITION BY user_id, board_id ORDER BY points DESC, earned_at ASC, id ASC
            ) AS duplicate_rank FROM points_entries
          ) AS ranked WHERE duplicate_rank > 1
        )
    """))
    op.create_index("uq_points_entries_user_board", "points_entries", ["user_id", "board_id"], unique=True)


def downgrade() -> None:
    op.drop_index("uq_points_entries_user_board", table_name="points_entries")
    # Cofnięcie migracji nie odtworzy wyników usuniętych podczas scalania duplikatów.
