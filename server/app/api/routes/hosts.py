from fastapi import APIRouter, status

from ...repositories import host as host_repository
from ...schemas.host import Host, HostCreate, HostStatus
from ...services import host as host_service
from ...ssh.config import list_config_hosts

router = APIRouter(prefix="/hosts", tags=["hosts"])


@router.get("/suggestions")
def suggest_hosts() -> list[str]:
    """Host names found in the SSH config of the machine the server runs on."""
    return list_config_hosts()


@router.get("/status")
def check_hosts() -> list[HostStatus]:
    """Try an SSH login to every registered host and report how each one went."""
    return host_service.check_hosts()


@router.post("", status_code=status.HTTP_201_CREATED)
def create_host(body: HostCreate) -> Host:
    return host_repository.create_host(body.target)


@router.delete("/{host_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_host(host_id: int) -> None:
    host_repository.delete_host(host_id)
