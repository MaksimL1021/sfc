"""Immutable exam material, independently versioned from the editable catalog."""

from alembic import op

revision = "0018_variant_releases"
down_revision = "0017_bank"
branch_labels = None
depends_on = None


def upgrade():
    op.execute(
        """CREATE TABLE content_variant_sync_summary (singleton boolean PRIMARY KEY CHECK (singleton), finished_at timestamptz NOT NULL, counts jsonb NOT NULL)"""
    )
    op.execute("""CREATE TABLE content_variant_task_revision (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        kim bigint NOT NULL, number smallint NOT NULL CHECK (number BETWEEN 1 AND 27),
        digest text NOT NULL, body jsonb NOT NULL, answer text NOT NULL,
        UNIQUE (kim, number, digest)
    )""")
    op.execute("""CREATE TABLE content_variant_release (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        kim bigint NOT NULL, digest text NOT NULL, grading jsonb NOT NULL,
        published_at timestamptz NOT NULL DEFAULT now(), UNIQUE (kim, digest)
    )""")
    op.execute("""CREATE TABLE content_variant_release_item (
        release_id uuid NOT NULL REFERENCES content_variant_release,
        number smallint NOT NULL CHECK (number BETWEEN 1 AND 27),
        task_id uuid NOT NULL REFERENCES content_variant_task_revision,
        PRIMARY KEY (release_id, number)
    )""")
    op.execute("""CREATE TABLE content_variant_publication (
        variant_id varchar(64) PRIMARY KEY REFERENCES content_variants ON DELETE CASCADE,
        release_id uuid NOT NULL REFERENCES content_variant_release,
        checked_at timestamptz NOT NULL DEFAULT now()
    )""")


def downgrade():
    op.drop_table("content_variant_sync_summary")
    for table in ("publication", "release_item", "release", "task_revision"):
        op.execute(f"DROP TABLE content_variant_{table}")
