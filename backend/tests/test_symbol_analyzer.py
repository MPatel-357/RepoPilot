
from app.services.symbol_analyzer import analyze_symbols


def test_extract_symbols(tmp_path):
    source = tmp_path / "example.py"

    source.write_text(
        "def validate_token():\n"
        "    return True\n"
        "\n"
        "def login():\n"
        "    return validate_token()\n"
        "\n"
        "class AuthService:\n"
        "    def logout(self):\n"
        "        return True\n",
        encoding="utf-8",
    )

    result = analyze_symbols(str(source))

    names = {s["name"] for s in result["symbols"]}

    assert "validate_token" in names
    assert "login" in names
    assert "AuthService" in names
    assert "AuthService.logout" in names

    assert result["total_symbols"] == 4


def test_local_function_call(tmp_path):
    source = tmp_path / "calls.py"

    source.write_text(
        "def helper():\n"
        "    return 42\n"
        "\n"
        "def main():\n"
        "    return helper()\n",
        encoding="utf-8",
    )

    result = analyze_symbols(str(source))

    assert {
        "caller": "main",
        "callee": "helper",
        "line": 5,
        "resolution": "local",
    } in result["calls"]


def test_unresolved_call(tmp_path):
    source = tmp_path / "unknown.py"

    source.write_text(
        "def main():\n"
        "    return external_function()\n",
        encoding="utf-8",
    )

    result = analyze_symbols(str(source))

    assert result["calls"][0]["resolution"] == "unresolved"
