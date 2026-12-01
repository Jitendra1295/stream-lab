import { useState } from "react";
import { api } from "../services/api";

export default function BufferLab() {
    const [size, setSize] = useState(100);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const run = async (
        action: "allocate" | "release"
    ) => {
        setLoading(true);

        try {
            const { data } = await api.post(
                `/lab/buffer/${action}`,
                { sizeMB: size }
            );

            setMessage(data.message);
            console.log(data);

        } catch (error) {
            console.error(error);
            setMessage("Operation failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="chart-card">
            <h2>Buffer Memory Lab</h2>

            <select
                value={size}
                onChange={(e) =>
                    setSize(Number(e.target.value))
                }
            >
                <option value={10}>10 MiB</option>
                <option value={50}>50 MiB</option>
                <option value={100}>100 MiB</option>
            </select>

            <button
                disabled={loading}
                onClick={() => run("allocate")}
            >
                Allocate Buffer
            </button>

            <button
                disabled={loading}
                onClick={() => run("release")}
            >
                Release Buffer
            </button>

            <p>{message}</p>
        </section>
    );
}