"""A user's exam history, with one active attempt per variant."""

from alembic import op

revision = "0002_variant_attempt"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE progress_variant_attempt (
        id uuid PRIMARY KEY, user_id uuid NOT NULL, course_id varchar(64) NOT NULL,
        variant_id varchar(64) NOT NULL, release_id uuid NOT NULL, layout jsonb NOT NULL,
        version bigint NOT NULL DEFAULT 0, answers jsonb NOT NULL DEFAULT '{}',
        drafts jsonb NOT NULL DEFAULT '{}', current_number smallint NOT NULL DEFAULT 1,
        started_at timestamptz NOT NULL DEFAULT now(), submitted_at timestamptz,
        result jsonb, CHECK ((result IS NULL) = (submitted_at IS NULL))
    )""")
    op.execute("""CREATE UNIQUE INDEX progress_variant_active ON progress_variant_attempt
        (user_id,course_id,variant_id) WHERE submitted_at IS NULL""")
    op.execute("""CREATE INDEX progress_variant_history ON progress_variant_attempt
        (user_id,course_id,variant_id,started_at DESC)""")


def downgrade():
    op.drop_table("progress_variant_attempt")
