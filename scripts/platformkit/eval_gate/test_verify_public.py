"""Tests of the public check: the real tree passes, a changed holdout or README row fails."""
from scripts.platformkit.eval_gate.verify_public import HOLDOUT, README, readme_rows, verify


def _copy(tmp_path, flipped):
    """Copy of the holdout with the outcome flipped on the first `flipped` matches."""
    lines = HOLDOUT.read_text(encoding="utf-8").splitlines()
    for i in range(1, flipped + 1):
        head, y = lines[i].rsplit(",", 1)
        lines[i] = f"{head},{1 - int(y)}"
    path = tmp_path / "holdout.csv"
    path.write_bytes(("\n".join(lines) + "\n").encode("utf-8"))
    return path


def test_published_tree_verifies_and_names_what_it_cannot_recompute(capsys):
    assert verify() == 0
    out = capsys.readouterr().out.splitlines()
    rows = readme_rows(README.read_text(encoding="utf-8"))
    missing = [x for x in out if x.startswith("not recomputable from the public tree: ")]
    assert len(missing) == len(rows) - 1 > 0
    assert any("NBA winner" in x for x in missing) and any("MLB winner" in x for x in missing)
    assert not any("Soccer" in x for x in missing)
    assert out[-1] == f"VERIFY: 1 recomputed and equal, {len(missing)} not recomputable, 0 different"


def test_untouched_copy_passes(tmp_path):
    assert verify(_copy(tmp_path, 0)) == 0


def test_one_changed_row_fails(tmp_path, capsys):
    assert verify(_copy(tmp_path, 1)) == 1
    assert capsys.readouterr().out.splitlines()[-1].endswith("1 different")


def test_many_changed_rows_fail_on_the_scores_too(tmp_path, capsys):
    assert verify(_copy(tmp_path, 500)) == 1
    line = next(x for x in capsys.readouterr().out.splitlines() if "model Brier" in x)
    assert line.endswith("DIFFERENT")


def test_empty_holdout_fails(tmp_path):
    path = tmp_path / "empty.csv"
    path.write_bytes(b"")
    assert verify(path) == 1


def test_readme_row_with_another_figure_fails(tmp_path):
    text = README.read_text(encoding="utf-8")
    assert "| 0.2465 |" in text
    path = tmp_path / "README.md"
    path.write_text(text.replace("| 0.2465 |", "| 0.2365 |"), encoding="utf-8")
    assert verify(readme=path) == 1


def test_readme_row_with_model_and_close_swapped_fails(tmp_path):
    text = README.read_text(encoding="utf-8")
    assert "| 0.2465 | close 0.2390 |" in text
    path = tmp_path / "README.md"
    path.write_text(text.replace("| 0.2465 | close 0.2390 |", "| 0.2390 | close 0.2465 |"), encoding="utf-8")
    assert verify(readme=path) == 1
