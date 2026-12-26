import { use } from 'echarts/core';
import { CustomChart, PieChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

use([PieChart, CustomChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

export default defineNuxtPlugin(() => {});
