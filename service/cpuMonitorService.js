
const CPU_THRESHOLD = 70;
const MONITOR_INTERVAL = 1000;
const MAX_CONSECUTIVE_SPIKES = 5;

let monitorInterval = null;
let consecutiveSpikes = 0;

const startCPUMonitoring = () => {

    if (monitorInterval) {
        return;
    }

    let previousCPU = process.cpuUsage();
    let previousTime = process.hrtime.bigint();

    consecutiveSpikes = 0;

    console.log("CPU monitoring started");
    console.log(`CPU threshold: ${CPU_THRESHOLD}%`);

    monitorInterval = setInterval(() => {

        const currentCPU = process.cpuUsage();
        const currentTime = process.hrtime.bigint();

        const userCPU =
            currentCPU.user - previousCPU.user;

        const systemCPU =
            currentCPU.system - previousCPU.system;

        const totalCPUTime = userCPU + systemCPU;

        const elapsedTime =
            Number(currentTime - previousTime) / 1000;

        const cpuUsage =
            (totalCPUTime / elapsedTime) * 100;

        console.log(`CPU Usage: ${cpuUsage.toFixed(2)}%`);

        previousCPU = currentCPU;
        previousTime = currentTime;

        if (cpuUsage >= CPU_THRESHOLD) {

            consecutiveSpikes++;

            console.warn(
                `CPU threshold exceeded: ${cpuUsage.toFixed(2)}%`
            );

            console.warn(
                `Consecutive CPU spikes: ${consecutiveSpikes}/${MAX_CONSECUTIVE_SPIKES}`
            );

            if (consecutiveSpikes >= MAX_CONSECUTIVE_SPIKES) {

                console.warn(
                    "Sustained high CPU utilization detected"
                );

                console.warn(
                    "Restarting Node.js server..."
                );

                stopCPUMonitoring();

                process.exit(1);
            }

        } else {

            if (consecutiveSpikes > 0) {
                console.log(
                    "CPU usage returned to normal. Resetting spike counter."
                );
            }

            consecutiveSpikes = 0;
        }

    }, MONITOR_INTERVAL);
};

const stopCPUMonitoring = () => {

    if (monitorInterval) {

        clearInterval(monitorInterval);

        monitorInterval = null;
        consecutiveSpikes = 0;

        console.log("CPU monitoring stopped");
    }
};

module.exports = {
    startCPUMonitoring,
    stopCPUMonitoring
};
