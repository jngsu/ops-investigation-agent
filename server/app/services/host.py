from concurrent.futures import ThreadPoolExecutor

from ..repositories import host as host_repository
from ..schemas.host import HostStatus
from ..ssh.check import check_host

MAX_PARALLEL_CHECKS = 8


def check_hosts() -> list[HostStatus]:
    """Try every registered host at once, so one slow host does not hold up the rest."""
    hosts = host_repository.list_hosts()
    if not hosts:
        return []

    with ThreadPoolExecutor(max_workers=min(len(hosts), MAX_PARALLEL_CHECKS)) as pool:
        results = pool.map(lambda host: check_host(host.target), hosts)

    return [
        HostStatus(id=host.id, target=host.target, state=state, detail=detail)
        for host, (state, detail) in zip(hosts, results, strict=True)
    ]
