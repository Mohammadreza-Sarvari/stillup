import httpx


async def get_location(client, previous):
    """This computer's public IP and rough location, or None if we can't find the IP.

    ipwho.is allows 1,000 free lookups a day, so we only ask it when the IP has changed.
    """
    try:
        response = await client.get("https://api.ipify.org")
        ip = response.raise_for_status().text.strip()
    except httpx.HTTPError:
        return None

    if previous and previous["ip"] == ip and previous["country"]:
        return previous
    return {"ip": ip, **await look_up(client, ip)}


async def look_up(client, ip):
    try:
        response = await client.get(f"https://ipwho.is/{ip}")
        data = response.raise_for_status().json()
        return {"city": data["city"], "country": data["country"], "provider": data["connection"]["isp"]}
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        return {"city": None, "country": None, "provider": None}
