// Thermometer component
export function renderThermometer(temperature, score) {
  // temperature: 'COLD', 'WARM', 'HOT'
  // score: 0-10
  
  const fillHeight = (score / 10) * 100;
  
  const colors = {
    'COLD': { gradient: 'linear-gradient(180deg, #60a5fa, #3b82f6)', glow: '#3b82f6' },
    'WARM': { gradient: 'linear-gradient(180deg, #fbbf24, #f59e0b)', glow: '#f59e0b' },
    'HOT': { gradient: 'linear-gradient(180deg, #f87171, #ef4444)', glow: '#ef4444' }
  };
  
  const color = colors[temperature] || colors['COLD'];
  
  return `
    <div class="thermometer-container" title="${temperature} - Score: ${score}/10">
      <div class="thermometer">
        <div class="thermometer-tube">
          <div class="thermometer-fill" style="
            height: ${fillHeight}%;
            background: ${color.gradient};
            box-shadow: 0 0 10px ${color.glow};
          "></div>
        </div>
        <div class="thermometer-bulb" style="
          background: ${color.gradient};
          box-shadow: 0 0 15px ${color.glow};
        "></div>
      </div>
      <span class="thermometer-label">${score}/10</span>
    </div>
  `;
}
