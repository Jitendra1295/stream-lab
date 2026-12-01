import { useEffect, useState } from "react";
import { api } from "../services/api";

import type {
    MemoryMetrics,
    MemoryHistory,
} from "../types/metrics";

export function useMemoryMetrics() {
    const [metrics, setMetrics] =
        useState<MemoryMetrics | null>(null);

    const [history, setHistory] =
        useState<MemoryHistory[]>([]);

    const [connected, setConnected] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        let timer: ReturnType<typeof setTimeout>;

        const fetchMetrics = async () => {
            try {
                const { data } = await api.get<MemoryMetrics>(
                    "/metrics",
                    { signal: controller.signal }
                );

                if (controller.signal.aborted) return;

                setMetrics(data);
                setConnected(true);

                setHistory((prev) => [
                    ...prev.slice(-59),
                    {
                        ...data,
                        time: new Date().toLocaleTimeString(),
                    },
                ]);

            } catch {
                if (!controller.signal.aborted) {
                    setConnected(false);
                }
            } finally {
                if (!controller.signal.aborted) {
                    timer = setTimeout(fetchMetrics, 1000);
                }
            }
        };

        fetchMetrics();

        return () => {
            controller.abort();
            clearTimeout(timer);
        };
    }, []);

    return { metrics, history, connected };
}