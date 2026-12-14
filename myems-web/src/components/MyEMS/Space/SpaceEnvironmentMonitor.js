import React, { Fragment, useContext, useEffect, useState } from 'react';
import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Col,
  Form,
  FormGroup,
  Input,
  Label,
  Row,
  Spinner
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Cascader from 'rc-cascader';
import RealtimeData from './RealtimeData';
import { getCookieValue, createCookie, checkEmpty, handleAPIError, getPaginationArray } from '../../../helpers/utils';
import withRedirect from '../../../hoc/withRedirect';
import { withTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { APIBaseURL, settings } from '../../../config';
import AppContext from '../../../context/Context';
import blankPage from '../../../assets/img/generic/blank-page.png';
import './SpaceEnvironmentMonitor.css';

const SENSORS_PER_PAGE = 6;

const uniqueSensors = list => {
  if (!Array.isArray(list)) {
    return [];
  }
  const seen = new Set();
  const result = [];
  list.forEach(sensor => {
    if (!sensor || sensor.id === undefined || sensor.id === null) {
      return;
    }
    const key = String(sensor.id);
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    result.push(sensor);
  });
  return result;
};

const SpaceEnvironmentMonitor = ({ setRedirect, setRedirectUrl, t }) => {
  const { isDark } = useContext(AppContext);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectSensorList, setSelectSensorList] = useState([]);
  const [selectedSpaceName, setSelectedSpaceName] = useState(undefined);
  const [cascaderOptions, setCascaderOptions] = useState(undefined);
  const [sensorList, setSensorList] = useState([]);
  const [spinnerHidden, setSpinnerHidden] = useState(false);
  const [currentSensorId, setCurrentSensorId] = useState(null);
  const [clockNow, setClockNow] = useState(() => new Date());

  useEffect(() => {
    let is_logged_in = getCookieValue('is_logged_in');
    let user_name = getCookieValue('user_name');
    let user_display_name = getCookieValue('user_display_name');
    let user_uuid = getCookieValue('user_uuid');
    let token = getCookieValue('token');
    if (checkEmpty(is_logged_in) || checkEmpty(token) || checkEmpty(user_uuid) || !is_logged_in) {
      setRedirectUrl(`/authentication/basic/login`);
      setRedirect(true);
    } else {
      createCookie('is_logged_in', true, settings.cookieExpireTime);
      createCookie('user_name', user_name, settings.cookieExpireTime);
      createCookie('user_display_name', user_display_name, settings.cookieExpireTime);
      createCookie('user_uuid', user_uuid, settings.cookieExpireTime);
      createCookie('token', token, settings.cookieExpireTime);
    }
  }, [setRedirect, setRedirectUrl]);

  useEffect(() => {
    let timer = setInterval(() => {
      let is_logged_in = getCookieValue('is_logged_in');
      if (is_logged_in === null || !is_logged_in) {
        setRedirectUrl(`/authentication/basic/login`);
        setRedirect(true);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [setRedirect, setRedirectUrl]);

  useEffect(() => {
    const clockTimer = setInterval(() => setClockNow(new Date()), 1000);
    return () => clearInterval(clockTimer);
  }, []);

  const applySensorList = list => {
    const sensors = uniqueSensors(list);
    setSensorList(sensors);
    setSpinnerHidden(true);
    if (sensors.length > 0) {
      setCurrentSensorId(sensors[0].id);
      setCurrentPage(1);
    } else {
      setCurrentSensorId(null);
      setSelectSensorList([]);
      setCurrentPage(1);
    }
  };

  const loadSensors = spaceId => {
    setSpinnerHidden(false);
    let isResponseOK = false;
    fetch(APIBaseURL + '/spaces/' + spaceId + '/sensors', {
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
          applySensorList(Array.isArray(json) ? json : []);
        } else {
          handleAPIError(json, setRedirect, setRedirectUrl, t, toast);
        }
      })
      .catch(err => {
        console.log(err);
      });
  };

  useEffect(() => {
    let isResponseOK = false;
    fetch(APIBaseURL + '/spaces/tree', {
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
          json = JSON.parse(
            JSON.stringify([json])
              .split('"id":')
              .join('"value":')
              .split('"name":')
              .join('"label":')
          );
          setCascaderOptions(json);
          setSelectedSpaceName([json[0]].map(o => o.label));
          const selectedSpaceID = [json[0]].map(o => o.value);
          loadSensors(selectedSpaceID);
        } else {
          handleAPIError(json, setRedirect, setRedirectUrl, t, toast);
        }
      })
      .catch(err => {
        console.log(err);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  useEffect(() => {
    if (sensorList.length === 0) {
      setSelectSensorList([]);
      return;
    }
    const maxPage = Math.ceil(sensorList.length / SENSORS_PER_PAGE);
    const safePage = Math.min(Math.max(currentPage, 1), maxPage);
    if (safePage !== currentPage) {
      setCurrentPage(safePage);
      return;
    }
    const indexOfLastSensor = safePage * SENSORS_PER_PAGE;
    const indexOfFirstSensor = indexOfLastSensor - SENSORS_PER_PAGE;
    setSelectSensorList(sensorList.slice(indexOfFirstSensor, indexOfLastSensor));
  }, [currentPage, sensorList]);

  const labelClasses = 'ls text-uppercase text-600 font-weight-semi-bold mb-0';

  const onSpaceCascaderChange = (value, selectedOptions) => {
    setSelectedSpaceName(selectedOptions.map(o => o.label).join('/'));
    loadSensors(value[value.length - 1]);
  };

  const handlePageChange = pageNumber => {
    const maxPage = Math.ceil(sensorList.length / SENSORS_PER_PAGE) || 1;
    const safePage = Math.min(Math.max(pageNumber, 1), maxPage);
    if (safePage === currentPage) {
      return;
    }
    setCurrentPage(safePage);
  };

  const formatClock = date => {
    const pad = n => String(n).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  };

  const maxPage = Math.ceil(sensorList.length / SENSORS_PER_PAGE) || 0;

  return (
    <Fragment>
      <div className={`env-monitor-page${isDark ? ' is-dark' : ''}`}>
        <Breadcrumb>
          <BreadcrumbItem>{t('Space Data')}</BreadcrumbItem>
          <BreadcrumbItem active>{t('Environment Monitor')}</BreadcrumbItem>
        </Breadcrumb>

        <div className="env-mon-toolbar">
          <div className="env-mon-toolbar__left">
            <Form>
              <FormGroup className="form-group">
                <Label className={labelClasses} for="space">
                  {t('Space')}
                </Label>
                <br />
                <Cascader
                  options={cascaderOptions}
                  onChange={onSpaceCascaderChange}
                  changeOnSelect
                  expandTrigger="hover"
                >
                  <Input
                    bsSize="sm"
                    className="env-mon-space-input"
                    value={selectedSpaceName || ''}
                    readOnly
                  />
                </Cascader>
              </FormGroup>
            </Form>
            {!spinnerHidden && <Spinner color="light" size="sm" className="mb-1" />}
          </div>

          <div className="env-mon-toolbar__right">
            <span className="env-mon-chip env-mon-chip--live">
              <span className="env-mon-chip__dot" />
              LIVE
            </span>
            <span className="env-mon-chip">
              <FontAwesomeIcon icon="eye" className="mr-1" />
              {t('Total Sensors')}
              <span className="env-mon-chip__value">{sensorList.length}</span>
            </span>
            {maxPage > 0 && (
              <span className="env-mon-chip">
                {currentPage}/{maxPage}
              </span>
            )}
            <span className="env-mon-clock">{formatClock(clockNow)}</span>
          </div>
        </div>

        {spinnerHidden && selectSensorList.length === 0 && (
          <div className="env-mon-empty">
            <img className="img-fluid" src={blankPage} alt="" />
            <span>{t('No data found')}</span>
          </div>
        )}

        <Row noGutters className="env-mon-grid">
          {selectSensorList.map(sensor => (
            <Col lg="4" md="6" key={`sensor-${sensor.id}`}>
              <RealtimeData
                sensorId={sensor.id}
                sensorName={sensor.name}
                isActive={sensor.id === currentSensorId}
                isDark={isDark}
                onClick={() => setCurrentSensorId(sensor.id)}
              />
            </Col>
          ))}
        </Row>

        {maxPage > 1 && (
          <div className="env-mon-pager">
            <Button
              color="falcon-default"
              size="sm"
              type="button"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              title={t('Previous Page')}
            >
              <FontAwesomeIcon icon="chevron-left" />
            </Button>
            {getPaginationArray(sensorList.length, SENSORS_PER_PAGE, currentPage)
              .filter(item => item !== 'ellipsis')
              .map(pageNumber => (
                <Button
                  color={currentPage === pageNumber ? 'falcon-primary' : 'falcon-default'}
                  size="sm"
                  type="button"
                  onClick={() => handlePageChange(pageNumber)}
                  key={`page-${pageNumber}`}
                >
                  {pageNumber}
                </Button>
              ))}
            <Button
              color="falcon-default"
              size="sm"
              type="button"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= maxPage}
              title={t('Next Page')}
            >
              <FontAwesomeIcon icon="chevron-right" />
            </Button>
          </div>
        )}
      </div>
    </Fragment>
  );
};

export default withTranslation()(withRedirect(SpaceEnvironmentMonitor));
