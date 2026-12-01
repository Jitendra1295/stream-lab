interface Props {
    title: string;
    value: number;
    description: string;
}

export default function MemoryCard({
    title,
    value,
    description,
}: Props) {
    const memory = (value / 1024 / 1024).toFixed(2);

    return (
        <div className="memory-card">
            <p>{title}</p>

            <h2>{memory} MiB</h2>

            <small>{description}</small>
        </div>
    );
}