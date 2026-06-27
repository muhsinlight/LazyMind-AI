interface ScoreGaugeProps {
  score: number | null;
  isLoading: boolean;
}

export function ScoreGauge({ score, isLoading }: ScoreGaugeProps) {
  if (isLoading) {
    return (
      <div className="glass-card p-6 flex flex-col items-center justify-center">
        <div className="w-36 h-36 skeleton rounded-full" />
        <div className="w-24 h-4 skeleton mt-4" />
      </div>
    );
  }

  const displayScore = score ?? 0;
  const circumference = 2 * Math.PI * 58;
  const strokeDashoffset =
    circumference - (displayScore / 100) * circumference;

  const getScoreColor = (s: number) => {
    if (s >= 70) return { stroke: '#6E8E65', text: 'text-sage-600', label: 'Harika gidiyorsun! 🌿' };
    if (s >= 40) return { stroke: '#D37B5D', text: 'text-terra-500', label: 'Fena değil, devam! ☀️' };
    return { stroke: '#708A9C', text: 'text-mblue-500', label: 'Biraz daha odaklanabilirsin 💭' };
  };

  const { stroke, text, label } = getScoreColor(displayScore);

  return (
    <div className="glass-card p-6 flex flex-col items-center">
      <h3 className="text-sm font-medium text-charcoal-300 mb-4">
        Günün Verimlilik Skoru
      </h3>

      {/* Circular gauge */}
      <div className="relative w-40 h-40">
        <svg
          className="w-full h-full -rotate-90"
          viewBox="0 0 128 128"
        >
          {/* Background circle */}
          <circle
            cx="64"
            cy="64"
            r="58"
            fill="none"
            stroke="#E8DDD0"
            strokeWidth="8"
          />
          {/* Progress circle */}
          <circle
            cx="64"
            cy="64"
            r="58"
            fill="none"
            stroke={stroke}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-display font-bold ${text}`}>
            {displayScore}%
          </span>
        </div>
      </div>

      {/* Label */}
      <p className="text-sm text-charcoal-400 mt-3 text-center">
        {score === null ? 'Henüz veri yok' : label}
      </p>
    </div>
  );
}
