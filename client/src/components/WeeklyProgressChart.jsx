
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

// Convert a date into YYYY-MM-DD format.
const getDateKey = (date) => {
  if (!date) return "";

  if (typeof date === "string") {
    return date.slice(0, 10);
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "";
  }

  return [
    parsedDate.getFullYear(),
    String(parsedDate.getMonth() + 1).padStart(2, "0"),
    String(parsedDate.getDate()).padStart(2, "0"),
  ].join("-");
};

// Format minutes into hours and minutes.
const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes} min`;
  if (remainingMinutes === 0) return `${hours} hr`;

  return `${hours} hr ${remainingMinutes} min`;
};

// Format weekday and date.
const formatDay = (date) => {
  return {
    day: date.toLocaleDateString("en-IN", {
      weekday: "short",
    }),
    date: date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    }),
  };
};

// Custom chart tooltip.
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) {
    return null;
  }

  return (
    <div className="weekly-custom-tooltip">
      <strong>{label}</strong>

      {payload.map((item) => (
        <div className="tooltip-row" key={item.dataKey}>
          <span
            className="tooltip-dot"
            style={{ background: item.color }}
          />

          <span>
            {item.name}: {formatDuration(Number(item.value || 0))}
          </span>
        </div>
      ))}
    </div>
  );
};

const WeeklyProgressChart = ({ sessions = [] }) => {
  const today = new Date();

  // Generate the last seven days, including today.
  const weeklyData = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);

    date.setDate(today.getDate() - (6 - index));

    const dateKey = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");

    const dailySessions = sessions.filter(
      (session) => getDateKey(session.studyDate) === dateKey
    );

    const plannedMinutes = dailySessions.reduce(
      (total, session) => {
        const duration = Number(session.duration || 0);

        return total + (
          Number.isFinite(duration) && duration > 0
            ? duration
            : 0
        );
      },
      0
    );

    const completedMinutes = dailySessions
      .filter((session) => session.status === "Completed")
      .reduce((total, session) => {
        const duration = Number(session.duration || 0);

        return total + (
          Number.isFinite(duration) && duration > 0
            ? duration
            : 0
        );
      }, 0);

    const labels = formatDay(date);

    return {
      day: labels.day,
      date: labels.date,
      label: `${labels.day}, ${labels.date}`,
      plannedMinutes,
      completedMinutes,
    };
  });

  // Calculate weekly totals.
  const totalPlannedMinutes = weeklyData.reduce(
    (total, day) => total + day.plannedMinutes,
    0
  );

  const totalCompletedMinutes = weeklyData.reduce(
    (total, day) => total + day.completedMinutes,
    0
  );

  // Calculate completion percentage.
  const completionRate =
    totalPlannedMinutes > 0
      ? Math.round(
          (totalCompletedMinutes / totalPlannedMinutes) * 100
        )
      : 0;

  const hasSessions = totalPlannedMinutes > 0;

  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 6);

  const dateRange = `${weekStart.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  })} - ${today.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })}`;

  return (
    <section className="weekly-progress-card">

      {/* Heading */}
      <div className="weekly-progress-heading">
        <div>
          <div className="weekly-title-row">
            <div className="weekly-heading-icon">
              <span>↗</span>
            </div>

            <h2>Weekly Study Progress</h2>
          </div>

          <p>
            Track your study activity and monitor your weekly
            learning goals.
          </p>
        </div>

        <div className="weekly-date-range">
          <span>LAST 7 DAYS</span>
          <strong>{dateRange}</strong>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="weekly-progress-summary">

        <div className="weekly-stat-card planned-stat">
          <div className="weekly-stat-top">
            <span>Planned Study Time</span>
            <div className="weekly-stat-icon">
              <span>◷</span>
            </div>
          </div>

          <h3>{formatDuration(totalPlannedMinutes)}</h3>

          <p>Total scheduled study duration</p>
        </div>

        <div className="weekly-stat-card completed-stat">
          <div className="weekly-stat-top">
            <span>Completed Study Time</span>
            <div className="weekly-stat-icon">
              <span>✓</span>
            </div>
          </div>

          <h3>{formatDuration(totalCompletedMinutes)}</h3>

          <p>Time spent on completed sessions</p>
        </div>

        <div className="weekly-stat-card rate-stat">
          <div className="weekly-stat-top">
            <span>Completion Rate</span>
            <div className="weekly-stat-icon">
              <span>◎</span>
            </div>
          </div>

          <h3>{completionRate}%</h3>

          <p>Based on planned study duration</p>
        </div>

      </div>

      {/* Progress Indicator */}
      <div className="weekly-completion-section">
        <div className="weekly-completion-heading">
          <div>
            <strong>Weekly Goal Progress</strong>
            <p>Completed compared to planned study time</p>
          </div>

          <strong className="weekly-completion-value">
            {completionRate}%
          </strong>
        </div>

        <div
          className="weekly-progress-track"
          role="progressbar"
          aria-label="Weekly study completion rate"
          aria-valuenow={completionRate}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div
            className="weekly-progress-fill"
            style={{
              width: `${Math.min(completionRate, 100)}%`,
            }}
          />
        </div>
      </div>

      {/* Weekly Chart */}
      <div className="weekly-chart-section">
        <div className="weekly-chart-heading">
          <div>
            <h3>Study Activity</h3>
            <p>Daily planned and completed study duration</p>
          </div>
        </div>

        {hasSessions ? (
          <div className="weekly-chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeklyData}
                margin={{
                  top: 15,
                  right: 10,
                  left: -15,
                  bottom: 5,
                }}
                barGap={8}
                barCategoryGap="25%"
              >
                <CartesianGrid
                  stroke="#e9eef5"
                  strokeDasharray="4 4"
                  vertical={false}
                />

                <XAxis
                  dataKey="label"
                  tick={{
                    fill: "#64748b",
                    fontSize: 11,
                  }}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={12}
                />

                <YAxis
                  tick={{
                    fill: "#94a3b8",
                    fontSize: 11,
                  }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => `${value}m`}
                />

                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "#f1f5f9" }}
                />

                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  iconSize={9}
                  wrapperStyle={{
                    paddingBottom: "20px",
                    fontSize: "12px",
                  }}
                />

                <Bar
                  dataKey="plannedMinutes"
                  name="Planned"
                  fill="#93c5fd"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={32}
                />

                <Bar
                  dataKey="completedMinutes"
                  name="Completed"
                  fill="#16a34a"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="weekly-chart-empty">
            <div className="weekly-empty-icon">📊</div>

            <h3>No study activity yet</h3>

            <p>
              Your weekly progress will appear here once you
              schedule study sessions.
            </p>
          </div>
        )}
      </div>

    </section>
  );
};

export default WeeklyProgressChart;
