import React, { Component } from 'react';
import { Line } from 'react-chartjs-2';
import { Card, CardBody, CardHeader } from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { rgbaColor, handleAPIError, getCookieValue, floatFormatter } from '../../../helpers/utils';
import { withTranslation } from 'react-i18next';
import { APIBaseURL } from '../../../config';
import { toast } from 'react-toastify';
import withRedirect from '../../../hoc/withRedirect';

const formatTimeLabels = labels =>
  Array.isArray(labels) ? labels.map(label => (typeof label === 'string' ? label.replace('T', ' ') : label)) : labels;

const ACCENT_LIGHT = '#ffffff';
const ACCENT_DARK = '#9ec9ff';

const chartOptions = {
  maintainAspectRatio: false,
  interaction: {
    mode: 'index',
    intersect: false
  },
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: 'rgba(6, 18, 32, 0.92)',
      titleColor: '#ffffff',
      bodyColor: '#e8f7ff',
      borderColor: 'rgba(255, 255, 255, 0.25)',
      borderWidth: 1,
      displayColors: false,
      padding: 8
    }
  },
  scales: {
    y: {
      display: true,
      ticks: {
        color: rgbaColor('#ffffff', 0.85),
        maxTicksLimit: 4,
        padding: 6,
        font: { size: 10 }
      },
      grid: {
        color: rgbaColor('#ffffff', 0.14),
        borderColor: rgbaColor('#ffffff', 0.28),
        drawBorder: true
      }
    },
    x: {
      ticks: {
        color: rgbaColor('#ffffff', 0.75),
        maxTicksLimit: 5,
        padding: 4,
        font: { size: 9 },
        callback: function(value, index) {
          const timeStr = this.chart.data.labels[index];
          if (timeStr) {
            const match = timeStr.match(/\d{2}:\d{2}/);
            return match ? match[0] : '';
          }
          return '';
        }
      },
      grid: {
        color: rgbaColor('#ffffff', 0.1),
        borderColor: rgbaColor('#ffffff', 0.24),
        drawBorder: true
      }
    }
  }
};

class RealtimeChart extends Component {
  _isMounted = false;
  refreshInterval;
  chartRef = React.createRef();
  state = {
    trendLog: [],
    timestamps: [],
    currentEnergyValue: undefined,
    energyValuePointName: undefined,
    lastUpdatedAt: null,
    pointList: []
  };

  componentWillUnmount() {
    this._isMounted = false;
    clearInterval(this.refreshInterval);
  }

  applyPayload = json => {
    const values = json['energy_value']['values'] || [];
    const stamps = json['energy_value']['timestamps'] || [];
    const length = values.length;
    const trendLog = length > 60 ? values.slice(length - 60) : values;
    const timestamps = formatTimeLabels(length > 60 ? stamps.slice(length - 60) : stamps);
    const currentRaw = trendLog.length > 0 ? trendLog[trendLog.length - 1] : undefined;
    const currentEnergyValue =
      currentRaw !== undefined && currentRaw !== null && !isNaN(parseFloat(currentRaw))
        ? floatFormatter(parseFloat(currentRaw).toFixed(3))
        : '';

    const pointList = [];
    (json['parameters']['names'] || []).forEach((currentName, index) => {
      const currentValues = json['parameters']['values'][index] || [];
      pointList.push({
        name: currentName,
        value: currentValues.length > 0 ? currentValues[currentValues.length - 1] : undefined
      });
    });

    if (this._isMounted) {
      this.setState({
        trendLog,
        timestamps,
        currentEnergyValue,
        energyValuePointName: json['energy_value']['name'],
        pointList,
        lastUpdatedAt: new Date()
      });
    }
  };

  fetchRealtime = () => {
    const { t, setRedirect, setRedirectUrl, meterId } = this.props;
    let isResponseOK = false;
    fetch(APIBaseURL + '/reports/meterrealtime?meterid=' + meterId, {
      method: 'GET',
      headers: {
        'Content-type': 'application/json',
        'User-UUID': getCookieValue('user_uuid'),
        Token: getCookieValue('token')
      },
      body: null
    })
      .then(response => {
        if (response.ok) {
          isResponseOK = true;
        }
        return response.json();
      })
      .then(json => {
        if (isResponseOK) {
          this.applyPayload(json);
        } else {
          handleAPIError(json, setRedirect, setRedirectUrl, t, toast);
        }
      })
      .catch(err => {
        console.log(err);
      });
  };

  componentDidMount() {
    this._isMounted = true;
    this.fetchRealtime();
    this.refreshInterval = setInterval(() => {
      this.fetchRealtime();
    }, (60 + Math.floor(Math.random() * 10)) * 1000);
  }

  getTrendDelta = () => {
    const { trendLog } = this.state;
    if (!Array.isArray(trendLog) || trendLog.length < 2) {
      return null;
    }
    const latest = parseFloat(trendLog[trendLog.length - 1]);
    const previous = parseFloat(trendLog[trendLog.length - 2]);
    if (isNaN(latest) || isNaN(previous)) {
      return null;
    }
    const delta = latest - previous;
    return {
      delta,
      direction: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'
    };
  };

  getChartData = () => {
    const accent = this.props.isDark ? ACCENT_DARK : ACCENT_LIGHT;
    const chart = this.chartRef.current;
    let gradient = rgbaColor(accent, 0.2);
    if (chart && chart.ctx) {
      const ctx = chart.ctx;
      gradient = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height || 150);
      gradient.addColorStop(0, rgbaColor(accent, 0.35));
      gradient.addColorStop(1, rgbaColor(accent, 0.02));
    }

    return {
      labels: this.state.timestamps,
      datasets: [
        {
          data: this.state.trendLog,
          borderColor: accent,
          backgroundColor: gradient,
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 3,
          tension: 0.35,
          fill: true
        }
      ]
    };
  };

  formatPointValue = value => {
    if (value === undefined || value === null || value === '') {
      return '—';
    }
    const num = parseFloat(value);
    if (!isNaN(num)) {
      return floatFormatter(num.toFixed(3));
    }
    return String(value);
  };

  render() {
    const { t, meterName } = this.props;
    const trend = this.getTrendDelta();
    const updatedLabel = this.state.lastUpdatedAt ? this.state.lastUpdatedAt.toLocaleTimeString() : '';

    return (
      <Card className="meter-rt-card">
        <CardHeader className="pb-0 pt-3 px-3">
          <div className="meter-rt-card__head">
            <h5 className="meter-rt-card__title" title={meterName}>
              {meterName}
            </h5>
            <span className="meter-rt-card__live">
              <span className="meter-rt-card__live-dot" />
              LIVE
            </span>
          </div>
          <div className="meter-rt-card__value-row">
            <div className="meter-rt-card__value">
              {this.state.currentEnergyValue !== undefined && this.state.currentEnergyValue !== ''
                ? this.state.currentEnergyValue
                : '—'}
            </div>
            {trend && (
              <div className={`meter-rt-card__delta is-${trend.direction}`}>
                <FontAwesomeIcon
                  icon={trend.direction === 'down' ? 'arrow-down' : trend.direction === 'up' ? 'arrow-up' : 'minus'}
                  className="mr-1"
                />
                {Math.abs(trend.delta).toFixed(3)}
              </div>
            )}
          </div>
        </CardHeader>
        <CardBody className="pt-0 px-3 pb-3">
          <div className="meter-rt-card__meta">
            <span title={this.state.energyValuePointName}>
              {t('Trend in the last hour of Energy Value Point')}
            </span>
            {updatedLabel && <span>{updatedLabel}</span>}
          </div>
          <div className="meter-rt-card__chart">
            <Line ref={this.chartRef} data={this.getChartData()} options={chartOptions} />
          </div>
          {this.state.pointList.length > 0 && (
            <div className="meter-rt-card__points">
              {this.state.pointList.map((pointItem, index) => (
                <div className="meter-rt-card__point" key={`${pointItem.name}-${index}`}>
                  <span className="meter-rt-card__point-name" title={pointItem.name}>
                    {pointItem.name}
                  </span>
                  <span className="meter-rt-card__point-value">{this.formatPointValue(pointItem.value)}</span>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    );
  }
}

export default withTranslation()(withRedirect(RealtimeChart));
