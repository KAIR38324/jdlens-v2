/** A dead main process must not leave a localhost service behind on Windows. */
export function watchParent(pid: number, stop: () => void): NodeJS.Timeout {
    const timer = setInterval(() => { try {
        process.kill(pid, 0);
    }
    catch {
        clearInterval(timer);
        stop();
    } }, 1000);
    timer.unref();
    return timer;
}
