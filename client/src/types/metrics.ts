export interface MemoryMetrics {
    rss: number;
    heapTotal: number;
    heapUsed: number;
    external: number;
    arrayBuffers: number;
}

export interface MemoryHistory extends MemoryMetrics {
    time: string;
}