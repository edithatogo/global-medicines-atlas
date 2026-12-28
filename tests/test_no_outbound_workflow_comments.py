"""Standing outbound prohibition applies to every workflow command."""

import re
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[1]
WORKFLOWS = sorted((ROOT / ".github/workflows").glob("*.yml"))
PYTHON_SOURCES = sorted((ROOT / "scripts").rglob("*.py")) + sorted(
    (ROOT / "src").rglob("*.py")
)
OUTBOUND = re.compile(
    r"\bgh\s+(?:issue|pr)\s+comment\b|issues\.createComment|chat\.postMessage|sendMail",
    re.IGNORECASE,
)
ISSUE_COMMENT_POST = re.compile(
    r"issues/[0-9]+/comments[\s\S]{0,200}?(?:--method[\s\S]{0,40}?POST|['\"]POST['\"])",
    re.IGNORECASE,
)


def test_codecov_disables_pull_request_comments():
    configuration = yaml.safe_load((ROOT / "codecov.yml").read_text())
    assert configuration["comment"] is False


@pytest.mark.parametrize("path", WORKFLOWS, ids=lambda path: path.name)
def test_workflow_has_no_outbound_comment_command_or_issue_write(path):
    document = yaml.load(path.read_text(), Loader=yaml.BaseLoader)
    for job in document.get("jobs", {}).values():
        permissions = job.get("permissions", {})
        assert permissions.get("issues") != "write"
        for step in job.get("steps", []):
            assert OUTBOUND.search(step.get("run", "")) is None
    assert ISSUE_COMMENT_POST.search(path.read_text()) is None


@pytest.mark.parametrize("path", PYTHON_SOURCES, ids=lambda path: path.name)
def test_python_source_has_no_outbound_issue_comment_post(path):
    source = path.read_text(encoding="utf-8")
    assert ISSUE_COMMENT_POST.search(source) is None
    assert OUTBOUND.search(source) is None


def test_maintenance_requires_owner_dispatch_and_branch_opt_in():
    path = ROOT / ".github/workflows/local-agent-maintenance.yml"
    workflow = yaml.load(path.read_text(), Loader=yaml.BaseLoader)
    assert set(workflow["on"]) == {"workflow_dispatch"}
    inputs = workflow["on"]["workflow_dispatch"]["inputs"]
    assert inputs["dry_run"]["default"] == "true"
    assert inputs["allow_write_branch"]["default"] == "false"
    job = workflow["jobs"]["maintain"]
    assert job["permissions"] == {
        "contents": "write",
        "issues": "read",
        "pull-requests": "read",
    }
    assert "secrets" not in job
    assert "github.event.repository.private == false" in job["if"]
    assert "github.actor_id == github.repository_owner_id" in job["if"]
    assert "github.triggering_actor == github.repository_owner" in job["if"]
    assert "github.event.repository.default_branch" in job["if"]
    options = job["with"]
    assert "allow_write_pr" not in options
    assert options["dry_run"] == "${{ inputs.dry_run != false }}"
    assert (
        options["allow_write_branch"]
        == "${{ inputs.allow_write_branch == true }}"
    )
    pin = options["standards_ref"]
    assert re.fullmatch(r"[0-9a-f]{40}", pin)
    assert job["uses"] == (
        "edithatogo/repository-standards/.github/workflows/"
        f"local-agent-maintenance.yml@{pin}"
    )
