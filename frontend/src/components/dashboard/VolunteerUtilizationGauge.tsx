import React from 'react';
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip } from 'recharts';

interface VolunteerUtilizationGaugeProps {
  rate: number; // 0–1
}

export function VolunteerUtilizationGauge({ rate }: VolunteerUtilizationGaugeProps) {
  const percentage = Math.round(rate * 100);
  const data = [{ name: 'Utilization', value: percentage, fill: '#1A56DB' }];

  return (
    <div className="flex flex-col items-center">
      <ResponsiveContainer width="100%" height={160}>
        <RadialBarChart
          cx="50%"
          cy="50%"
          innerRadius="60%"
          outerRadius="90%"
          barSize={16}
          data={data}
          startAngle={90}
          endAngle={-270}
        >
          <RadialBar
            background={{ fill: '#e5e7eb' }}
            dataKey="value"
            cornerRadius={8}
          />
          <Tooltip formatter={(v) => [`${v}%`, 'Utilization']} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="-mt-12 text-center">
        <p className="text-3xl font-bold text-gray-900">{percentage}%</p>
        <p className="text-xs text-gray-500">This week</p>
      </div>
    </div>
  );
}
