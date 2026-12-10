import { useEffect, useRef } from "react";
import { useMantineColorScheme } from "@mantine/core";
import * as echarts from "echarts/core";
import { PieChart, LineChart, BarChart, TreemapChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent, AriaComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { EChartsCoreOption, EChartsType } from "echarts/core";

echarts.use([PieChart, LineChart, BarChart, TreemapChart, GridComponent, TooltipComponent, LegendComponent, AriaComponent, CanvasRenderer]);
const palette = ["#315d9f", "#5d8ab9", "#258b86", "#c39a51", "#8879ab", "#a0afbd", "#b77982", "#668b68"];

export default function CanvasChart({ option, label, height, onItemClick }: { option: EChartsCoreOption; label: string; height: number; onItemClick?: (id:string)=>void }) {
  const host = useRef<HTMLDivElement>(null);
  const chartRef = useRef<EChartsType | null>(null);
  const { colorScheme } = useMantineColorScheme();

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const chart = echarts.init(element, colorScheme === "dark" ? "dark" : undefined);
    chartRef.current = chart;
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(element);
    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, [colorScheme]);

  useEffect(() => {
    chartRef.current?.setOption({
      backgroundColor: "transparent", color: palette, animation: false, aria: { enabled: false },
      ...option,
      // Canvas tooltips handle formatted text without interpreting data labels as HTML.
      ...(option.tooltip ? { tooltip: { ...option.tooltip, renderMode: "richText" } } : {}),
    }, { notMerge: true });
  }, [colorScheme, option]);

  useEffect(()=>{
    const chart=chartRef.current;
    if(!chart||!onItemClick)return;
    const click=(event:unknown)=>{
      const data=(event as {data?:unknown})?.data;
      if(data&&typeof data==="object"&&"id" in data&&typeof data.id==="string")onItemClick(data.id);
    };
    chart.on("click",click);
    return ()=>{chart.off("click",click);};
  },[colorScheme,onItemClick]);

  return <div ref={host} style={{ height, width: "100%" }} role="img" aria-label={label}/>;
}
