import json
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest

from ausbildung_automator.adapters.arbeitsagentur import (
    ArbeitsagenturAdapter,
    construct_source_url,
    normalize_opportunity,
)
from ausbildung_automator.adapters.base import (
    ScrapeQuery,
    SourceHealthError,
    SourceHealthOk,
    SourceHealthTimeout,
)

pytestmark = pytest.mark.asyncio


@pytest.fixture
def sample_json():
    path = Path(__file__).parent / "fixtures" / "arbeitsagentur_sample.json"
    return json.loads(path.read_text())


def test_construct_source_url():
    url = construct_source_url("123-S")
    assert url == "https://www.arbeitsagentur.de/jobsuche/suche?angebotsart=4&referenznummer=123-S"


def test_normalize_opportunity_parsing(sample_json):
    raw = sample_json["ergebnisliste"][0]
    opp = normalize_opportunity(raw)

    assert opp.title == "Fachinformatiker/in - Anwendungsentwicklung"
    assert opp.company_name == "Tech Corp GmbH"
    assert opp.city == "Berlin"
    assert opp.zip == "10115"
    assert opp.salary_min == 28000
    assert opp.salary_max == 35000
    assert opp.contract_duration == "unbefristet"
    assert opp.source_url == "https://www.arbeitsagentur.de/jobsuche/suche?angebotsart=4&referenznummer=10000-1198539074-S"
    assert "Tech Corp GmbH" in opp.raw_payload
    assert opp.last_seen_at is not None


def test_normalize_opportunity_null_handling():
    raw = {"stellenangebotsTitel": "Dev"}
    opp = normalize_opportunity(raw)

    assert opp.title == "Dev"
    assert opp.company_name == "Unbekannt"
    assert opp.city == "Unbekannt"
    assert opp.zip is None
    assert opp.salary_min is None
    assert opp.contract_duration is None


@patch("ausbildung_automator.adapters.arbeitsagentur.AsyncSession.get")
async def test_health_ok(mock_get):
    mock_resp = MagicMock()
    mock_resp.raise_for_status.return_value = None
    mock_get.return_value = mock_resp

    adapter = ArbeitsagenturAdapter("test-key")
    health = await adapter.health()
    assert isinstance(health, SourceHealthOk)


@patch("ausbildung_automator.adapters.arbeitsagentur.AsyncSession.get")
async def test_health_timeout(mock_get):
    mock_get.side_effect = TimeoutError("Connection timed out")

    adapter = ArbeitsagenturAdapter("test-key")
    health = await adapter.health()
    assert isinstance(health, SourceHealthTimeout)


@patch("ausbildung_automator.adapters.arbeitsagentur.AsyncSession.get")
async def test_health_error(mock_get):
    mock_get.side_effect = Exception("503 Service Unavailable")

    adapter = ArbeitsagenturAdapter("test-key")
    health = await adapter.health()
    assert isinstance(health, SourceHealthError)
    assert "503 Service Unavailable" in health.error_message


@patch("ausbildung_automator.adapters.arbeitsagentur.AsyncSession.get")
async def test_scrape_success(mock_get, sample_json):
    mock_resp = MagicMock()
    mock_resp.json.side_effect = [sample_json, {"ergebnisliste": []}]
    mock_get.return_value = mock_resp

    adapter = ArbeitsagenturAdapter("test-key")
    query = ScrapeQuery(job_title="Dev", city="Berlin", radius_km=25)

    result = await adapter.scrape(query)
    assert len(result.errors) == 0
    assert len(result.opportunities) == 2
    assert result.opportunities[0].title == "Fachinformatiker/in - Anwendungsentwicklung"


@patch("ausbildung_automator.adapters.arbeitsagentur.AsyncSession.get")
async def test_scrape_empty_results(mock_get):
    mock_resp = MagicMock()
    mock_resp.json.return_value = {"ergebnisliste": []}
    mock_get.return_value = mock_resp

    adapter = ArbeitsagenturAdapter("test-key")
    query = ScrapeQuery(job_title="Empty", city="Berlin")

    result = await adapter.scrape(query)
    assert len(result.opportunities) == 0
    assert len(result.errors) == 0


@patch("ausbildung_automator.adapters.arbeitsagentur.AsyncSession.get")
async def test_scrape_malformed_json_caught(mock_get):
    mock_resp = MagicMock()
    mock_resp.json.side_effect = json.JSONDecodeError("Expecting value", "", 0)
    mock_get.return_value = mock_resp

    adapter = ArbeitsagenturAdapter("test-key")
    query = ScrapeQuery(job_title="Error", city="Berlin")

    result = await adapter.scrape(query)
    assert len(result.opportunities) == 0
    assert len(result.errors) == 1
    assert "Expecting value" in result.errors[0]

def test_raw_payload_granularity(sample_json):
    raw = sample_json["ergebnisliste"][0]
    opp = normalize_opportunity(raw)
    assert "ergebnisliste" not in opp.raw_payload
    assert "10000-1198539074-S" in opp.raw_payload

@patch("ausbildung_automator.adapters.arbeitsagentur.asyncio.sleep")
@patch("ausbildung_automator.adapters.arbeitsagentur.AsyncSession.get")
async def test_503_retry_exhaustion(mock_get, mock_sleep):
    mock_resp = MagicMock()
    mock_resp.status_code = 503
    mock_resp.raise_for_status.side_effect = Exception("503 Server Error")
    mock_get.return_value = mock_resp

    adapter = ArbeitsagenturAdapter("test-key")
    query = ScrapeQuery(job_title="Dev", city="Berlin")
    result = await adapter.scrape(query)

    assert mock_get.call_count == 3
    assert len(result.errors) == 1
    assert "503 Server Error" in result.errors[0]

@patch("ausbildung_automator.adapters.arbeitsagentur.asyncio.sleep")
@patch("ausbildung_automator.adapters.arbeitsagentur.AsyncSession.get")
async def test_max_results_capping(mock_get, mock_sleep):
    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = {"ergebnisliste": [{"referenznummer": "1"}] * 100}
    mock_get.return_value = mock_resp

    adapter = ArbeitsagenturAdapter("test-key")
    query = ScrapeQuery(job_title="Dev", city="Berlin")
    result = await adapter.scrape(query)

    assert len(result.opportunities) == 500
    assert mock_get.call_count == 5
