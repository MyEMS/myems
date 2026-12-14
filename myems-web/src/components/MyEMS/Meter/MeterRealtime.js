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
import RealtimeChart from './RealtimeChart';
import { getCookieValue, createCookie, checkEmpty, handleAPIError, getPaginationArray } from '../../../helpers/utils';
import withRedirect from '../../../hoc/withRedirect';
import { withTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { APIBaseURL, settings } from '../../../config';
import AppContext from '../../../context/Context';
import './MeterRealtime.css';

const METERS_PER_PAGE = 8;

const uniqueMeters = list => {
  if (!Array.isArray(list)) {
    return [];
  }
  const seen = new Set();
  const result = [];
  list.forEach(meter => {
    if (!meter || meter.id === undefined || meter.id === null) {
      return;
    }
    const key = String(meter.id);
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    result.push(meter);
  });
  return result;
};

const MeterRealtime = ({ setRedirect, setRedirectUrl, t }) => {
  const { isDark } = useContext(AppContext);
  const [cursor, setCursor] = useState(0);
  const [maxCursor, setMaxCursor] = useState(0);
  const [selectMeterList, setSelectMeterList] = useState([]);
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
  });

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

  const [selectedSpaceName, setSelectedSpaceName] = useState(undefined);
  const [cascaderOptions, setCascaderOptions] = useState(undefined);
  const [meterList, setMeterList] = useState([]);
  const [spinnerHidden, setSpinnerHidden] = useState(false);

  const loadMeters = spaceId => {
    setSpinnerHidden(false);
    let isResponseOK = false;
    fetch(APIBaseURL + '/spaces/' + spaceId + '/meters', {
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
          const meters = Array.isArray(json) ? json : [];
          setMeterList(uniqueMeters(meters));
          setSpinnerHidden(true);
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
          loadMeters(selectedSpaceID);
        } else {
          handleAPIError(json, setRedirect, setRedirectUrl, t, toast);
        }
      })
      .catch(err => {
        console.log(err);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  const labelClasses = 'ls text-uppercase text-600 font-weight-semi-bold mb-0';

  const onSpaceCascaderChange = (value, selectedOptions) => {
    setSelectedSpaceName(selectedOptions.map(o => o.label).join('/'));
    loadMeters(value[value.length - 1]);
  };

  useEffect(() => {
    const nextMaxCursor = meterList.length > 0 ? Math.ceil(meterList.length / METERS_PER_PAGE) : 0;
    setCursor(nextMaxCursor > 0 ? 1 : 0);
    setMaxCursor(nextMaxCursor);
  }, [meterList]);

  useEffect(() => {
    if (cursor >= 1) {
      setSelectMeterList(meterList.slice((cursor - 1) * METERS_PER_PAGE, cursor * METERS_PER_PAGE));
    } else {
      setSelectMeterList([]);
    }
  }, [cursor, meterList]);

  const handlePageChange = pageNumber => {
    const safePageNumber = Math.min(Math.max(pageNumber, 1), maxCursor);
    if (safePageNumber === cursor) {
      return;
    }
    setSelectMeterList([]);
    setCursor(safePageNumber);
  };

  const formatClock = date => {
    const pad = n => String(n).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  };

  return (
    <Fragment>
      <div className={`meter-realtime-page${isDark ? ' is-dark' : ''}`}>
        <Breadcrumb>
          <BreadcrumbItem>{t('Meter Data')}</BreadcrumbItem>
          <BreadcrumbItem active>{t('Meter Realtime')}</BreadcrumbItem>
        </Breadcrumb>

        <div className="meter-rt-toolbar">
          <div className="meter-rt-toolbar__left">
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
                    className="meter-rt-space-input"
                    value={selectedSpaceName || ''}
                    readOnly
                  />
                </Cascader>
              </FormGroup>
            </Form>
            {!spinnerHidden && <Spinner color="light" size="sm" className="mb-1" />}
          </div>

          <div className="meter-rt-toolbar__right">
            <span className="meter-rt-chip meter-rt-chip--live">
              <span className="meter-rt-chip__dot" />
              LIVE
            </span>
            <span className="meter-rt-chip">
              {t('Meter')}
              <span className="meter-rt-chip__value">{meterList.length}</span>
            </span>
            {maxCursor > 0 && (
              <span className="meter-rt-chip">
                {cursor}/{maxCursor}
              </span>
            )}
            <span className="meter-rt-clock">{formatClock(clockNow)}</span>
          </div>
        </div>

        {spinnerHidden && selectMeterList.length === 0 && (
          <div className="meter-rt-empty">{t('No data found')}</div>
        )}

        <Row noGutters className="meter-rt-grid">
          {selectMeterList.map(meter => (
            <Col lg="3" md="6" key={`meter-${meter.id}`}>
              <RealtimeChart meterId={meter.id} meterName={meter.name} isDark={isDark} />
            </Col>
          ))}
        </Row>

        {maxCursor > 0 && (
          <div className="meter-rt-pager">
            <Button
              color="falcon-default"
              size="sm"
              type="button"
              onClick={() => handlePageChange(cursor - 1)}
              disabled={cursor <= 1}
              title={t('Previous Page')}
            >
              <FontAwesomeIcon icon="chevron-left" />
            </Button>
            {getPaginationArray(meterList.length, METERS_PER_PAGE, cursor)
              .filter(item => item !== 'ellipsis')
              .map(pageNumber => (
                <Button
                  color={cursor === pageNumber ? 'falcon-primary' : 'falcon-default'}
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
              onClick={() => handlePageChange(cursor + 1)}
              disabled={cursor >= maxCursor}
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

export default withTranslation()(withRedirect(MeterRealtime));
