import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    CartesianGrid,
    ResponsiveContainer,
} from "recharts";

import MemoryCard from "../components/MemoryCard";
import { useMemoryMetrics } from "../hooks/useMemoryMetrics";
import BufferLab from "../components/BufferLab";
import FileUpload from "../components/FileUpload";
import UploadedFiles from "../components/UploadedFiles";
import { useState } from "react";

export default function Dashboard() {
    const [refreshKey, setRefreshKey] = useState(0);
    const { metrics, history, connected } =
        useMemoryMetrics();

    const chartData = history.map((item) => ({
        time: item.time,
        rss: item.rss / 1024 / 1024,
        heapUsed: item.heapUsed / 1024 / 1024,
        external: item.external / 1024 / 1024,
        arrayBuffers: item.arrayBuffers / 1024 / 1024,
    }));

    return (
        <main className="dashboard">
            <header className="header">
                <h1>StreamLab</h1>

                <span className={connected ? "online" : "offline"}>
                    {connected ? "● Connected" : "● Disconnected"}
                </span>
            </header>

            <p>Node.js Live Memory Monitoring</p>

            {metrics && (
                <section className="memory-grid">
                    <MemoryCard
                        title="RSS"
                        value={metrics.rss}
                        description="Resident process memory"
                    />

                    <MemoryCard
                        title="Heap Used"
                        value={metrics.heapUsed}
                        description="Used V8 heap memory"
                    />

                    <MemoryCard
                        title="Heap Total"
                        value={metrics.heapTotal}
                        description="Allocated V8 heap"
                    />

                    <MemoryCard
                        title="External"
                        value={metrics.external}
                        description="External native allocations"
                    />

                    <MemoryCard
                        title="Array Buffers"
                        value={metrics.arrayBuffers}
                        description="ArrayBuffer and Buffer memory"
                    />
                </section>
            )}
            <>
                <BufferLab />
            </>

            <>
                <FileUpload
                    onUploadSuccess={() =>
                        setRefreshKey((prev) => prev + 1)
                    }
                />
                <UploadedFiles refreshKey={refreshKey} />
            </>
            <section className="chart-card" style={{ marginTop: "2rem" }}>
                <h2>Live Memory Usage (MiB)</h2>

                <ResponsiveContainer width="100%" height={350}>
                    <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />

                        <XAxis dataKey="time" minTickGap={30} />
                        <YAxis />
                        <Tooltip />
                        <Legend />

                        <Line
                            dataKey="rss"
                            stroke="#2563eb"
                            dot={false}
                            isAnimationActive={false}
                        />

                        <Line
                            dataKey="heapUsed"
                            stroke="#16a34a"
                            dot={false}
                            isAnimationActive={false}
                        />

                        <Line
                            dataKey="external"
                            stroke="#d97706"
                            dot={false}
                            isAnimationActive={false}
                        />

                        <Line
                            dataKey="arrayBuffers"
                            stroke="#9333ea"
                            dot={false}
                            isAnimationActive={false}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </section>
        </main>
    );
}