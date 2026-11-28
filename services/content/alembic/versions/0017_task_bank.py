"""Versioned course task bank, independent of the course workbook tasks."""

from alembic import op

revision = "0017_bank"
down_revision = "0016"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE content_bank_revision (
        digest text PRIMARY KEY, source_id integer NOT NULL, number text NOT NULL,
        difficulty integer NOT NULL, created timestamptz NOT NULL, body jsonb NOT NULL
    )""")
    op.execute("CREATE INDEX content_bank_revision_number ON content_bank_revision(number, digest)")
    op.execute("""CREATE TABLE content_bank_release (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        published_at timestamptz NOT NULL DEFAULT now()
    )""")
    op.execute("""CREATE TABLE content_bank_item (
        release_id bigint NOT NULL REFERENCES content_bank_release ON DELETE CASCADE,
        source_id integer NOT NULL, digest text NOT NULL REFERENCES content_bank_revision,
        PRIMARY KEY (release_id, source_id)
    )""")
    op.execute("""CREATE TABLE content_bank_state (
        singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
        active bigint REFERENCES content_bank_release,
        last_success timestamptz, last_failure timestamptz, first_failure timestamptz, notified_at timestamptz, error text, pending_missing integer[] NOT NULL DEFAULT '{}'
    )""")
    op.execute("INSERT INTO content_bank_state DEFAULT VALUES")
    op.execute("""CREATE TABLE content_bank_override (
        source_id integer PRIMARY KEY, base_digest text REFERENCES content_bank_revision,
        body jsonb, difficulty integer, hidden boolean NOT NULL DEFAULT false,
        CHECK (body IS NULL OR base_digest IS NOT NULL)
    )""")


def downgrade():
    for table in ("override", "state", "item", "release", "revision"):
        op.execute(f"DROP TABLE content_bank_{table}")
