"""A handle on one running engine process, so another thread can stop it."""

import os
import signal
import subprocess
import threading


def kill_process_group(process: subprocess.Popen) -> None:
    """Kill the engine and everything it started (shells, ssh). Needs start_new_session."""
    try:
        os.killpg(process.pid, signal.SIGKILL)
    except ProcessLookupError:
        pass


class Run:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._process: subprocess.Popen | None = None
        self._stopped = False

    @property
    def stopped(self) -> bool:
        return self._stopped

    def attach(self, process: subprocess.Popen) -> None:
        """Called by the runner once the process exists. A stop asked for earlier applies now."""
        with self._lock:
            self._process = process
            if self._stopped:
                kill_process_group(process)

    def stop(self) -> None:
        with self._lock:
            self._stopped = True
            if self._process is not None:
                kill_process_group(self._process)
