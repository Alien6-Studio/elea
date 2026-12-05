import { LineChart } from "@alien6-studio/elea-graphics/react";
import "@alien6-studio/elea-graphics/styles.css";

export default function GraphicsConsumer() {
  return (
    <main>
      <h1>Consumer graphics</h1>
      <LineChart
        title="Pressure"
        source="Synthetic samples"
        data={[
          { hour: 1, kPa: 12.75 },
          { hour: 2, kPa: 15.5 },
        ]}
        x="hour"
        y="kPa"
        unit="kPa"
      />
    </main>
  );
}
