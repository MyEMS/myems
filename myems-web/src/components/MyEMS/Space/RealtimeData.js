import React, { Component } from 'react';
import { Card, CardHeader, CardBody } from 'reactstrap';
import { withTranslation } from 'react-i18next';
import { Line } from 'react-chartjs-2';
import { Chart } from 'chart.js';
import {
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  Tooltip,
  Legend,
  CategoryScale,
  Filler
} from 'chart.js';
import { APIBaseURL } from '../../../config';
import { getCookieValue, floatFormatter } from '../../../helpers/utils';
import { toast } from 'react-toastify';

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Title, Tooltip, Legend, Filler);

const TREND_COLORS_LIGHT = ['#ffffff', '#a8e0ff', '#ffe08a', '#b8f0c8', '#ffc2d4', '#d2c4ff'];
const TREND_COLORS_DARK = ['#9ec9ff', '#7ec8ff', '#e6c875', '#8fd4a8', '#e8a0b8', '#b8a8e0'];

class RealtimeData extends Component {
  _isMounted = false;
  refreshInterval;
  state = {
    pointList: [],
    trendData: {},
    loaded: false,
    lastUpdatedAt: null
  };

  componentWillUnmount() {
    this._isMounted = false;
    clearInterval(this.refreshInterval);
  }

  componentDidMount() {
    this._isMounted = true;
    this.fetchData();
    this.refreshInterval = setInterval(() => {
      this.fetchData();
    }, (60 + Math.floor(Math.random() * 10)) * 1000);
  }

  componentDidUpdate(prevProps) {
    if (prevProps.sensorId !== this.props.sensorId) {
      this.setState({ pointList: [], trendData: {}, loaded: false });
      this.fetchData();
    }
  }

  fetchData = async () => {
    try {
      const response = await fetch(
        `${APIBaseURL}/reports/spaceenvironmentmonitor?sensorid=${this.props.sensorId}&timerange=24h`,
        {
          method: 'GET',
          headers: {
            'Content-type': 'application/json',
            'User-UUID': getCookieValue('user_uuid'),
            Token: getCookieValue('token')
          }
        }
      );

      if (!response.ok) {
        throw new Error('Data fetch failed');
      }
      const json = await response.json();

      const pointList = [];
      const trendData = {};

      if (json['energy_value']) {
        const values = json['energy_value'].values || [];
        const timestamps = (json['energy_value'].timestamps || []).map(ts =>
          typeof ts === 'string' ? ts.substring(11, 16) : ts
        );
        pointList.push({
          name: json['energy_value'].name,
          value: values.length > 0 ? values[values.length - 1] : undefined
        });
        trendData[json['energy_value'].name] = { values, timestamps };
      }

      const names = (json['parameters'] && json['parameters']['names']) || [];
      names.forEach((name, index) => {
        const values = (json['parameters']['values'] && json['parameters']['values'][index]) || [];
        const rawTimestamps =
          (json['parameters']['timestamps'] && json['parameters']['timestamps'][index]) || [];
        const timestamps = rawTimestamps.map(ts => (typeof ts === 'string' ? ts.substring(11, 16) : ts));

        pointList.push({
          name,
          value: values.length > 0 ? values[values.length - 1] : undefined
        });
        trendData[name] = { values, timestamps };
      });

      if (this._isMounted) {
        this.setState({
          pointList: pointList.filter(item => item && item.name && String(item.name).trim()),
          trendData,
          loaded: true,
          lastUpdatedAt: new Date()
        });
      }
    } catch (err) {
      console.error('Realtime data fetch error:', err);
      toast.error(this.props.t(err.message || 'Data fetch failed'));
      if (this._isMounted) {
        this.setState({ loaded: true });
      }
    }
  };

  sampleData = (data, maxPoints = 24) => {
    if (!Array.isArray(data) || data.length <= maxPoints) {
      return data || [];
    }
    const step = Math.ceil(data.length / maxPoints);
    return data.filter((_, index) => index % step === 0);
  };

  formatValue = value => {
    if (value === undefined || value === null || value === '') {
      return '—';
    }
    const num = parseFloat(value);
    if (!isNaN(num)) {
      return floatFormatter(num.toFixed(2));
    }
    return String(value);
  };

  renderTrendChart = (name, data, colorIndex) => {
    const palette = this.props.isDark ? TREND_COLORS_DARK : TREND_COLORS_LIGHT;
    const color = palette[colorIndex % palette.length];
    const sampledValues = this.sampleData(data.values, 24);
    const sampledTimestamps = this.sampleData(data.timestamps, 24);

    return (
      <Line
        data={{
          labels: sampledTimestamps,
          datasets: [
            {
              label: name,
              data: sampledValues,
              borderColor: color,
              backgroundColor: `${color}33`,
              borderWidth: 2,
              pointRadius: 0,
              pointHoverRadius: 3,
              tension: 0.35,
              fill: true
            }
          ]
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              mode: 'index',
              intersect: false,
              backgroundColor: 'rgba(11, 23, 39, 0.9)',
              titleFont: { size: 10 },
              bodyFont: { size: 10 },
              borderColor: 'rgba(255, 255, 255, 0.2)',
              borderWidth: 1,
              displayColors: false
            }
          },
          scales: {
            x: { display: false },
            y: { display: false, beginAtZero: false }
          },
          interaction: {
            mode: 'nearest',
            axis: 'x',
            intersect: false
          }
        }}
      />
    );
  };

  render() {
    const { sensorName, isActive, onClick } = this.props;
    const { pointList, trendData, loaded, lastUpdatedAt } = this.state;
    const primaryPoints = pointList.slice(0, 4);
    const trendEntries = Object.keys(trendData).slice(0, 3);
    const updatedLabel = lastUpdatedAt ? lastUpdatedAt.toLocaleTimeString() : '';

    return (
      <Card className={`env-sensor-card ${isActive ? 'is-active' : ''}`} onClick={onClick}>
        <CardHeader className="pb-0 pt-3 px-3">
          <div className="env-sensor-card__head">
            <h5 className="env-sensor-card__title" title={sensorName}>
              {sensorName}
            </h5>
            <span className="env-sensor-card__live">
              <span className="env-sensor-card__live-dot" />
              LIVE
            </span>
          </div>
        </CardHeader>
        <CardBody className="pt-0 px-3 pb-3">
          {!loaded && <div className="env-sensor-card__loading">Loading…</div>}

          {loaded && primaryPoints.length === 0 && (
            <div className="env-sensor-card__loading">—</div>
          )}

          {primaryPoints.length > 0 && (
            <div className="env-sensor-card__metrics">
              {primaryPoints.map(item => (
                <div className="env-sensor-card__metric" key={`metric-${item.name}`}>
                  <span className="env-sensor-card__metric-name" title={item.name}>
                    {item.name}
                  </span>
                  <span className="env-sensor-card__metric-value">{this.formatValue(item.value)}</span>
                </div>
              ))}
            </div>
          )}

          {trendEntries.length > 0 && (
            <div className="env-sensor-card__trends">
              {trendEntries.map((name, index) => (
                <div className="env-sensor-card__trend" key={`trend-${name}`}>
                  <div className="env-sensor-card__trend-head">
                    <strong title={name}>{name}</strong>
                    <span>{this.formatValue(trendData[name].values.slice(-1)[0])}</span>
                  </div>
                  <div className="env-sensor-card__trend-chart">
                    {this.renderTrendChart(name, trendData[name], index)}
                  </div>
                </div>
              ))}
            </div>
          )}

          {updatedLabel && <div className="env-sensor-card__meta">{updatedLabel}</div>}
        </CardBody>
      </Card>
    );
  }
}

export default withTranslation()(RealtimeData);
