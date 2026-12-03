from alembic import op
import sqlalchemy as sa

revision = "0004_game_attempts"
down_revision = "0003_best_points"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "game_attempts",
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id"), primary_key=True),
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("board_id", sa.String(100), nullable=False),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("correct_answers", sa.Integer(), nullable=False),
        sa.Column("errors", sa.Integer(), nullable=False),
        sa.Column("quiz_revealed_pieces", sa.Integer(), nullable=False),
        sa.Column("total_pieces", sa.Integer(), nullable=False),
        sa.Column("max_errors", sa.Integer(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("game_attempts")
