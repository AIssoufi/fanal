"""Tests of the preview of the seven e-mails on a developer's machine."""

from email import message_from_bytes
from email.policy import default
from pathlib import Path

import pytest

from fanal.adapters.email.preview import preview_emails
from fanal.cli import main
from fanal.settings import Settings

STEMS = [
    "1-password_reset",
    "2-invitation",
    "3-access_request",
    "4-role_changed",
    "5-post_approved",
    "6-changes_requested",
    "7-publish_failed",
]
"""Files of the seven previews, in the order of the Emails mockup."""


def test_writes_each_e_mail_in_three_files_and_an_index(tmp_path: Path) -> None:
    folder = tmp_path / "previews"

    index = preview_emails(folder=folder, web_app_url="http://localhost:5173")

    assert index == folder / "index.html"
    expected = {f"{stem}.{extension}" for stem in STEMS for extension in ("html", "txt", "eml")}
    assert {file.name for file in folder.iterdir()} == expected | {"index.html"}
    html = (folder / "5-post_approved.html").read_text(encoding="utf-8")
    assert 'src="http://localhost:5173/email-logo.png"' in html
    assert "Parfait, merci pour la photo de l’atelier." in html
    text = (folder / "7-publish_failed.txt").read_text(encoding="utf-8")
    assert "Publication non envoyée sur Facebook et X\n" in text
    index_html = index.read_text(encoding="utf-8")
    assert '<a href="1-password_reset.html">Choisir un nouveau mot de passe Fanal</a>' in index_html
    assert index_html.count("<li>") == len(STEMS)


def test_writes_a_mime_message_that_a_mail_client_opens(tmp_path: Path) -> None:
    preview_emails(folder=tmp_path, web_app_url="http://localhost:5173")

    eml = message_from_bytes((tmp_path / "2-invitation.eml").read_bytes(), policy=default)

    assert eml["Subject"] == "Camille Roux vous invite sur Fanal"
    assert eml["To"] == "lea@maisonlumen.fr"
    assert [part.get_content_type() for part in eml.iter_parts()] == ["text/plain", "text/html"]


def test_replaces_the_previews_of_an_earlier_run(tmp_path: Path) -> None:
    (tmp_path / "1-password_reset.html").write_text("ancien", encoding="utf-8")

    preview_emails(folder=tmp_path, web_app_url="http://localhost:5173")

    assert (
        (tmp_path / "1-password_reset.html")
        .read_text(encoding="utf-8")
        .startswith("<!DOCTYPE html>")
    )


def test_runs_from_the_command_line(
    settings: Settings, tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    settings = settings.model_copy(update={"web_app_url": "https://fanal.issoufi.fr"})

    exit_code = main(["preview-emails", "--folder", str(tmp_path)], settings=settings)

    assert exit_code == 0
    assert (
        capsys.readouterr().out
        == f"Previews of the e-mails: {(tmp_path / 'index.html').as_uri()}\n"
    )
    html = (tmp_path / "3-access_request.html").read_text(encoding="utf-8")
    assert 'href="https://fanal.issoufi.fr/comptes"' in html
