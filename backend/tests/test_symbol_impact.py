
import pytest

from app.services.symbol_impact import analyze_symbol_impact


def test_symbol_impact(tmp_path):
    source = tmp_path / "auth.py"

    source.write_text(
        "def validate_token():\n"
        "    return True\n"
        "\n"
        "def login():\n"
        "    return validate_token()\n"
        "\n"
        "def authenticate_user():\n"
        "    return login()\n",
        encoding="utf-8",
    )

    result = analyze_symbol_impact(
        str(source), "validate_token"
    )

    assert result["total_affected"] == 2

    affected = {
        item["symbol"]: item
        for item in result["affected_symbols"]
    }

    assert affected["login"]["impact_type"] == "direct"
    assert affected["authenticate_user"]["impact_type"] == "indirect"
    assert affected["authenticate_user"]["distance"] == 2

    assert affected["authenticate_user"]["dependency_path"] == [
        "validate_token",
        "login",
        "authenticate_user",
    ]


def test_unknown_symbol(tmp_path):
    source = tmp_path / "example.py"
    source.write_text("def hello(): pass\n", encoding="utf-8")

    with pytest.raises(ValueError):
        analyze_symbol_impact(str(source), "missing")
