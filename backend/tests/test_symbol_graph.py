
from app.services.symbol_graph import build_symbol_graph


def test_symbol_graph(tmp_path):
    source = tmp_path / "auth.py"

    source.write_text(
        "def validate_token():\n"
        "    return True\n"
        "\n"
        "def login():\n"
        "    return validate_token()\n",
        encoding="utf-8",
    )

    result = build_symbol_graph(str(source))

    assert result["total_symbols"] == 2
    assert result["total_relationships"] == 1

    assert {
        "caller": "login",
        "callee": "validate_token",
    } in result["relationships"]


def test_no_relationships(tmp_path):
    source = tmp_path / "simple.py"

    source.write_text(
        "def hello():\n"
        "    return 'Hello'\n",
        encoding="utf-8",
    )

    result = build_symbol_graph(str(source))

    assert result["total_symbols"] == 1
    assert result["total_relationships"] == 0
