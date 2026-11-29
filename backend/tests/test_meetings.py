def test_create_meeting(client):
    response = client.post("/meetings", json={"title": "Reunião de teste"})
    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "Reunião de teste"
    assert body["status"].lower() == "received"


def test_get_meeting_by_id(client):
    created = client.post("/meetings", json={"title": "Teste de busca"})
    meeting_id = created.json()["id"]

    response = client.get(f"/meetings/{meeting_id}")
    assert response.status_code == 200
    assert response.json()["id"] == meeting_id


def test_get_meeting_not_found(client):
    response = client.get("/meetings/99999")
    assert response.status_code == 404


def test_list_meetings(client):
    client.post("/meetings", json={"title": "Teste listagem"})
    response = client.get("/meetings")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_rename_meeting_persists_trimmed_title_and_keeps_status(client):
    original = client.post("/meetings", json={"title": "Original"}).json()
    meeting_id = original["id"]
    url = f"/meetings/{meeting_id}"
    title = "Á" * 255

    response = client.patch(url, json={"title": f"  {title}  "})
    assert response.status_code == 200, response.text
    assert response.json()["title"] == title
    assert response.json()["status"] == original["status"]
    assert client.get(url).json()["title"] == title
    assert client.get("/meetings").json()[0]["title"] == title


def test_rename_meeting_rejects_invalid_titles(client):
    meeting = client.post("/meetings", json={"title": "Original"}).json()
    url = f"/meetings/{meeting['id']}"
    for title in ("", "  \t ", "a" * 256, None, 3):
        assert client.patch(url, json={"title": title}).status_code == 422
    assert client.get(url).json()["title"] == "Original"


def test_rename_meeting_requires_ownership(make_auth_client):
    owner, _ = make_auth_client(email="owner_rename@example.com")
    other, _ = make_auth_client(email="other_rename@example.com")
    meeting = owner.post("/meetings", json={"title": "Original"}).json()
    url = f"/meetings/{meeting['id']}"
    assert other.patch(url, json={"title": "Alterado"}).status_code == 404
    assert owner.get(url).json()["title"] == "Original"
