import React, { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import CountUp from 'react-countup';
import { Col, Row, Spinner } from 'reactstrap';
import CardSummary from '../common/CardSummary';
import LineChart from '../common/LineChart';
import { toast } from 'react-toastify';
import SharePie from '../common/SharePie';
import loadable from '@loadable/component';
import { getCookieValue, createCookie, checkEmpty, handleAPIError } from '../../../helpers/utils';
import withRedirect from '../../../hoc/withRedirect';
import { withTranslation } from 'react-i18next';
import moment from 'moment';
import { APIBaseURL, settings } from '../../../config';
import { v4 as uuid } from 'uuid';
import annotationPlugin from 'chartjs-plugin-annotation';
import { Chart as ChartJS } from 'chart.js';
import BarChart from '../common/BarChart';
import ChartSpacesStackBar from '../common/ChartSpacesStackBar';
import RealtimeSensor from '../common/RealtimeSensor';
import CustomizeMapBox from '../common/CustomizeMapBox';
import { useAIAssistantReportContext } from '../../../context/AIAssistantContext';

ChartJS.register(annotationPlugin);

const Dashboard = ({ setRedirect, setRedirectUrl, t }) => {
  let current_moment = moment();
  const [isFetchDashboard, setIsFetchDashboard] = useState(true);
  const [basePeriodBeginsDatetime, setBasePeriodBeginsDatetime] = useState(
      current_moment
          .clone()
          .subtract(1, 'years')
          .startOf('month')
  );
  const [basePeriodEndsDatetime, setBasePeriodEndsDatetime] = useState(current_moment.clone().subtract(1, 'years'));
  const [reportingPeriodBeginsDatetime, setReportingPeriodBeginsDatetime] = useState(
      current_moment
          .clone()
          .subtract(1, 'years')
          .startOf('month')
  );
  const [reportingPeriodEndsDatetime, setReportingPeriodEndsDatetime] = useState(current_moment);

  const [spinnerHidden, setSpinnerHidden] = useState(false);

  //Results
  const [costShareData, setCostShareData] = useState([]);
  const [timeOfUseShareData, setTimeOfUseShareData] = useState([]);
  const [TCEShareData, setTCEShareData] = useState([]);
  const [TCO2EShareData, setTCO2EShareData] = useState([]);

  const [thisYearBarList, setThisYearBarList] = useState([]);
  const [lastYearBarList, setLastYearBarList] = useState([]);
  const [thisMonthInputCardSummaryList, setThisMonthInputCardSummaryList] = useState([]);
  const [thisMonthCostCardSummaryList, setThisMonthCostCardSummaryList] = useState([]);
  const [thisMonthOutputCardSummaryList, setThisMonthOutputCardSummaryList] = useState([]);
  const [barLabels, setBarLabels] = useState([]);
  const [totalInTCE, setTotalInTCE] = useState({});
  const [totalInTCO2E, setTotalInTCO2E] = useState({});

  const [spaceInputLineChartLabels, setSpaceInputLineChartLabels] = useState([]);
  const [spaceInputLineChartData, setSpaceInputLineChartData] = useState({});
  const [spaceInputLineChartOptions, setSpaceInputLineChartOptions] = useState([]);
  const [spaceCostLineChartOptions, setSpaceCostLineChartOptions] = useState([]);
  const [spaceCostLineChartLabels, setSpaceCostLineChartLabels] = useState([]);
  const [spaceCostLineChartData, setSpaceCostLineChartData] = useState({});

  const [detailedDataTableData, setDetailedDataTableData] = useState([]);
  const [detailedDataTableColumns, setDetailedDataTableColumns] = useState([
    { dataField: 'startdatetime', text: t('Datetime'), sort: true }
  ]);

  const [childSpacesTableData, setChildSpacesTableData] = useState([]);
  const [childSpacesTableColumns, setChildSpacesTableColumns] = useState([
    { dataField: 'name', text: t('Child Spaces'), sort: true }
  ]);

  const [childSpacesInputData, setChildSpacesInputData] = useState([]);
  const [childSpacesCostData, setChildSpacesCostData] = useState([]);
  const [monthLabels, setMonthLabels] = useState([]);
  const [geojson, setGeojson] = useState([]);
  const [rootLatitude, setRootLatitude] = useState(null);
  const [rootLongitude, setRootLongitude] = useState(null);
  const [isMapDataLoaded, setIsMapDataLoaded] = useState(false);

  const [sensor, setSensor] = useState({});
  const [pointList, setPointList] = useState({});

  const dashboardReportRef = useRef(null);

  const buildSmartAnalysisContext = useCallback(() => dashboardReportRef.current, []);

  const notifyReportData = useAIAssistantReportContext(buildSmartAnalysisContext);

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
      //update expires time of cookies
      createCookie('is_logged_in', true, settings.cookieExpireTime);
      createCookie('user_name', user_name, settings.cookieExpireTime);
      createCookie('user_display_name', user_display_name, settings.cookieExpireTime);
      createCookie('user_uuid', user_uuid, settings.cookieExpireTime);
      createCookie('token', token, settings.cookieExpireTime);

      let isResponseOK = false;
      if (isFetchDashboard) {
        setIsFetchDashboard(false);
        toast(
            <Fragment>
              {t('Welcome to MyEMS')}
              <br />
              {t('An Industry Leading Open Source Energy Management System')}
            </Fragment>
        );

        fetch(
            APIBaseURL +
            '/reports/dashboard?' +
            'useruuid=' +
            user_uuid +
            '&baseperiodstartdatetime=' +
            (basePeriodBeginsDatetime != null ? basePeriodBeginsDatetime.format('YYYY-MM-DDTHH:mm:ss') : '') +
            '&baseperiodenddatetime=' +
            (basePeriodEndsDatetime != null ? basePeriodEndsDatetime.format('YYYY-MM-DDTHH:mm:ss') : '') +
            '&reportingperiodstartdatetime=' +
            reportingPeriodBeginsDatetime.format('YYYY-MM-DDTHH:mm:ss') +
            '&reportingperiodenddatetime=' +
            reportingPeriodEndsDatetime.format('YYYY-MM-DDTHH:mm:ss'),
            {
              method: 'GET',
              headers: {
                'Content-type': 'application/json',
                'User-UUID': getCookieValue('user_uuid'),
                Token: getCookieValue('token')
              },
              body: null
            }
        )
            .then(response => {
              if (response.ok) {
                isResponseOK = true;
              }
              return response.json();
            })
            .then(json => {
              if (isResponseOK) {
                dashboardReportRef.current = json;
                notifyReportData && notifyReportData();
                // hide spinner
                setSpinnerHidden(true);
                let labels = [];
                let thisYearBarList = [];
                let lastYearBarList = [];
                json['reporting_period_input']['names'].forEach((currentValue, index) => {
                  let cardSummaryItem = {};
                  cardSummaryItem['name'] = json['reporting_period_input']['names'][index];
                  cardSummaryItem['unit'] = json['reporting_period_input']['units'][index];
                  cardSummaryItem['subtotal'] = json['reporting_period_input']['subtotals'][index];
                  cardSummaryItem['increment_rate'] =
                      parseFloat(json['reporting_period_input']['increment_rates'][index] * 100).toFixed(2) + '%';
                  cardSummaryItem['subtotal_per_unit_area'] =
                      json['space']['area'] > 0
                          ? parseFloat(cardSummaryItem['subtotal'] / json['space']['area']).toFixed(3)
                          : 0.0;
                  cardSummaryItem['subtotal_per_capita'] =
                      json['space']['number_of_occupants'] > 0
                          ? parseFloat(cardSummaryItem['subtotal'] / json['space']['number_of_occupants']).toFixed(3)
                          : 0.0;
                  labels.push(
                      t('CATEGORY Consumption UNIT', { CATEGORY: null, UNIT: null }) +
                      cardSummaryItem['name'] +
                      cardSummaryItem['unit']
                  );
                  thisYearBarList.push(cardSummaryItem);
                });

                json['reporting_period_cost']['names'].forEach((currentValue, index) => {
                  let cardSummaryItem = {};
                  cardSummaryItem['name'] = json['reporting_period_cost']['names'][index];
                  cardSummaryItem['unit'] = json['reporting_period_cost']['units'][index];
                  cardSummaryItem['subtotal'] = json['reporting_period_cost']['subtotals'][index];
                  cardSummaryItem['increment_rate'] =
                      parseFloat(json['reporting_period_cost']['increment_rates'][index] * 100).toFixed(2) + '%';
                  cardSummaryItem['subtotal_per_unit_area'] =
                      json['space']['area'] > 0
                          ? parseFloat(cardSummaryItem['subtotal'] / json['space']['area']).toFixed(3)
                          : 0.0;
                  cardSummaryItem['subtotal_per_capita'] =
                      json['space']['number_of_occupants'] > 0
                          ? parseFloat(cardSummaryItem['subtotal'] / json['space']['number_of_occupants']).toFixed(3)
                          : 0.0;
                  labels.push(
                      t('CATEGORY Costs UNIT', { CATEGORY: null, UNIT: null }) +
                      cardSummaryItem['name'] +
                      cardSummaryItem['unit']
                  );
                  thisYearBarList.push(cardSummaryItem);
                });
                setBarLabels(labels);
                setThisYearBarList(thisYearBarList);

                json['base_period_input']['names'].forEach((currentValue, index) => {
                  let cardSummaryItem = {};
                  cardSummaryItem['name'] = json['base_period_input']['names'][index];
                  cardSummaryItem['unit'] = json['base_period_input']['units'][index];
                  cardSummaryItem['subtotal'] = json['base_period_input']['subtotals'][index];
                  cardSummaryItem['increment_rate'] = null;
                  cardSummaryItem['subtotal_per_unit_area'] =
                      json['space']['area'] > 0
                          ? parseFloat(cardSummaryItem['subtotal'] / json['space']['area']).toFixed(3)
                          : 0.0;
                  cardSummaryItem['subtotal_per_capita'] =
                      json['space']['number_of_occupants'] > 0
                          ? parseFloat(cardSummaryItem['subtotal'] / json['space']['number_of_occupants']).toFixed(3)
                          : 0.0;
                  lastYearBarList.push(cardSummaryItem);
                });

                json['base_period_cost']['names'].forEach((currentValue, index) => {
                  let cardSummaryItem = {};
                  cardSummaryItem['name'] = json['base_period_cost']['names'][index];
                  cardSummaryItem['unit'] = json['base_period_cost']['units'][index];
                  cardSummaryItem['subtotal'] = json['base_period_cost']['subtotals'][index];
                  cardSummaryItem['increment_rate'] = null;
                  cardSummaryItem['subtotal_per_unit_area'] =
                      json['space']['area'] > 0
                          ? parseFloat(cardSummaryItem['subtotal'] / json['space']['area']).toFixed(3)
                          : 0.0;
                  cardSummaryItem['subtotal_per_capita'] =
                      json['space']['number_of_occupants'] > 0
                          ? parseFloat(cardSummaryItem['subtotal'] / json['space']['number_of_occupants']).toFixed(3)
                          : 0.0;
                  lastYearBarList.push(cardSummaryItem);
                });
                setLastYearBarList(lastYearBarList);

                let timeOfUseArray = [];
                json['reporting_period_input']['energy_category_ids'].forEach((currentValue, index) => {
                  if (currentValue === 1) {
                    // energy_category_id 1 electricity
                    let timeOfUseItem = {};
                    timeOfUseItem['id'] = 1;
                    timeOfUseItem['name'] = t('Top-Peak');
                    timeOfUseItem['value'] = json['reporting_period_input']['toppeaks'][index];
                    timeOfUseItem['color'] = '#' + (((1 << 24) * Math.random()) | 0).toString(16);
                    timeOfUseArray.push(timeOfUseItem);

                    timeOfUseItem = {};
                    timeOfUseItem['id'] = 2;
                    timeOfUseItem['name'] = t('On-Peak');
                    timeOfUseItem['value'] = json['reporting_period_input']['onpeaks'][index];
                    timeOfUseItem['color'] = '#' + (((1 << 24) * Math.random()) | 0).toString(16);
                    timeOfUseArray.push(timeOfUseItem);

                    timeOfUseItem = {};
                    timeOfUseItem['id'] = 3;
                    timeOfUseItem['name'] = t('Mid-Peak');
                    timeOfUseItem['value'] = json['reporting_period_input']['midpeaks'][index];
                    timeOfUseItem['color'] = '#' + (((1 << 24) * Math.random()) | 0).toString(16);
                    timeOfUseArray.push(timeOfUseItem);

                    timeOfUseItem = {};
                    timeOfUseItem['id'] = 4;
                    timeOfUseItem['name'] = t('Off-Peak');
                    timeOfUseItem['value'] = json['reporting_period_input']['offpeaks'][index];
                    timeOfUseItem['color'] = '#' + (((1 << 24) * Math.random()) | 0).toString(16);
                    timeOfUseArray.push(timeOfUseItem);

                    timeOfUseItem = {};
                    timeOfUseItem['id'] = 5;
                    timeOfUseItem['name'] = t('Deep');
                    timeOfUseItem['value'] = json['reporting_period_input']['deeps'][index];
                    timeOfUseItem['color'] = '#' + (((1 << 24) * Math.random()) | 0).toString(16);
                    timeOfUseArray.push(timeOfUseItem);
                  }
                });
                setTimeOfUseShareData(timeOfUseArray);
                let totalInTCE = {};
                totalInTCE['value'] = json['reporting_period_input']['this_month_total_in_kgce'] / 1000; // convert from kg to t
                totalInTCE['increment_rate'] =
                    parseFloat(json['reporting_period_input']['this_month_increment_rate_in_kgce'] * 100).toFixed(2) + '%';
                totalInTCE['value_per_unit_area'] =
                    json['space']['area'] > 0
                        ? parseFloat((1000.0 * totalInTCE['value']) / json['space']['area']).toFixed(3)
                        : 0.0;
                totalInTCE['value_per_capita'] =
                    json['space']['number_of_occupants'] > 0
                        ? parseFloat((1000.0 * totalInTCE['value']) / json['space']['number_of_occupants']).toFixed(3)
                        : 0.0;
                setTotalInTCE(totalInTCE);

                let costDataArray = [];
                json['reporting_period_cost']['names'].forEach((currentValue, index) => {
                  let costDataItem = {};
                  costDataItem['id'] = index;
                  costDataItem['name'] = currentValue;
                  costDataItem['value'] = json['reporting_period_cost']['subtotals'][index];
                  costDataItem['color'] = '#' + (((1 << 24) * Math.random()) | 0).toString(16);
                  costDataArray.push(costDataItem);
                });

                setCostShareData(costDataArray);
                let totalInTCO2E = {};
                totalInTCO2E['value'] = json['reporting_period_input']['this_month_total_in_kgco2e'] / 1000; // convert from kg to t
                totalInTCO2E['increment_rate'] =
                    parseFloat(json['reporting_period_input']['this_month_increment_rate_in_kgco2e'] * 100).toFixed(2) +
                    '%';
                totalInTCO2E['value_per_unit_area'] =
                    json['space']['area'] > 0
                        ? parseFloat((1000.0 * totalInTCO2E['value']) / json['space']['area']).toFixed(3)
                        : 0.0;
                totalInTCO2E['value_per_capita'] =
                    json['space']['number_of_occupants'] > 0
                        ? parseFloat((1000.0 * totalInTCO2E['value']) / json['space']['number_of_occupants']).toFixed(3)
                        : 0.0;
                setTotalInTCO2E(totalInTCO2E);

                let TCEDataArray = [];
                json['reporting_period_input']['names'].forEach((currentValue, index) => {
                  let TCEDataItem = {};
                  TCEDataItem['id'] = index;
                  TCEDataItem['name'] = currentValue;
                  TCEDataItem['value'] = json['reporting_period_input']['subtotals_in_kgce'][index] / 1000;
                  TCEDataItem['color'] = '#' + (((1 << 24) * Math.random()) | 0).toString(16);
                  TCEDataArray.push(TCEDataItem);
                });
                setTCEShareData(TCEDataArray);

                let TCO2EDataArray = [];
                json['reporting_period_input']['names'].forEach((currentValue, index) => {
                  let TCO2EDataItem = {};
                  TCO2EDataItem['id'] = index;
                  TCO2EDataItem['name'] = currentValue;
                  TCO2EDataItem['value'] = json['reporting_period_input']['subtotals_in_kgco2e'][index] / 1000; // convert from kg to t
                  TCO2EDataItem['color'] = '#' + (((1 << 24) * Math.random()) | 0).toString(16);
                  TCO2EDataArray.push(TCO2EDataItem);
                });
                setTCO2EShareData(TCO2EDataArray);

                let timestamps = {};
                json['reporting_period_input']['timestamps'].forEach((currentValue, index) => {
                  timestamps['a' + index] = currentValue;
                });
                setSpaceInputLineChartLabels(timestamps);

                let values = {};
                json['reporting_period_input']['values'].forEach((currentValue, index) => {
                  values['a' + index] = currentValue;
                });
                setSpaceInputLineChartData(values);

                let input_names = [];
                let thisMonthInputArr = [];
                let thisMonthInputByEnergyCategoryId = {};
                json['reporting_period_input']['names'].forEach((currentValue, index) => {
                  let unit = json['reporting_period_input']['units'][index];
                  let thisMonthItem = {};
                  let energyCategoryId = json['reporting_period_input']['energy_category_ids'][index];
                  input_names.push({ value: 'a' + index, label: currentValue + ' (' + unit + ')' });
                  thisMonthItem['energy_category_id'] = energyCategoryId;
                  thisMonthItem['name'] = json['reporting_period_input']['names'][index];
                  thisMonthItem['unit'] = json['reporting_period_input']['units'][index];
                  thisMonthItem['subtotal'] =
                      json['reporting_period_input']['values'][index][
                      json['reporting_period_input']['values'][index].length - 1
                          ];
                  thisMonthItem['increment_rate'] =
                      parseFloat(json['reporting_period_input']['increment_rates'][index] * 100).toFixed(2) + '%';
                  thisMonthItem['subtotal_per_unit_area'] =
                      json['space']['area'] > 0
                          ? parseFloat(thisMonthItem['subtotal'] / json['space']['area']).toFixed(3)
                          : 0.0;
                  thisMonthItem['subtotal_per_capita'] =
                      json['space']['number_of_occupants'] > 0
                          ? parseFloat(thisMonthItem['subtotal'] / json['space']['number_of_occupants']).toFixed(3)
                          : 0.0;
                  thisMonthInputByEnergyCategoryId[energyCategoryId] = {
                    subtotal: thisMonthItem['subtotal'],
                    unit: thisMonthItem['unit']
                  };
                  thisMonthInputArr.push(thisMonthItem);
                });
                setSpaceInputLineChartOptions(input_names);
                setThisMonthInputCardSummaryList(thisMonthInputArr);

                let thisMonthOutputArr = [];
                let output_names = [];
                json['reporting_period_output']['names'].forEach((currentValue, index) => {
                  let unit = json['reporting_period_output']['units'][index];
                  let thisMonthItem = {};
                  output_names.push({ value: 'a' + index, label: currentValue + ' (' + unit + ')' });
                  thisMonthItem['name'] = json['reporting_period_output']['names'][index];
                  thisMonthItem['unit'] = json['reporting_period_output']['units'][index];
                  thisMonthItem['subtotal'] =
                      json['reporting_period_output']['values'][index][
                      json['reporting_period_output']['values'][index].length - 1
                          ];
                  thisMonthItem['increment_rate'] =
                      parseFloat(json['reporting_period_output']['increment_rates'][index] * 100).toFixed(2) + '%';
                  thisMonthItem['subtotal_per_unit_area'] =
                      json['space']['area'] > 0
                          ? parseFloat(thisMonthItem['subtotal'] / json['space']['area']).toFixed(3)
                          : 0.0;
                  thisMonthItem['subtotal_per_capita'] =
                      json['space']['number_of_occupants'] > 0
                          ? parseFloat(thisMonthItem['subtotal'] / json['space']['number_of_occupants']).toFixed(3)
                          : 0.0;
                  thisMonthOutputArr.push(thisMonthItem);
                });
                setThisMonthOutputCardSummaryList(thisMonthOutputArr);

                timestamps = {};
                json['reporting_period_cost']['timestamps'].forEach((currentValue, index) => {
                  timestamps['a' + index] = currentValue;
                });
                setSpaceCostLineChartLabels(timestamps);

                values = {};
                json['reporting_period_cost']['values'].forEach((currentValue, index) => {
                  values['a' + index] = currentValue;
                });
                setSpaceCostLineChartData(values);

                let cost_names = [];
                let thisMonthCostArr = [];
                json['reporting_period_cost']['names'].forEach((currentValue, index) => {
                  let thisMonthItem = {};
                  let unit = json['reporting_period_cost']['units'][index];
                  let energyCategoryId = json['reporting_period_cost']['energy_category_ids'][index];
                  cost_names.push({ value: 'a' + index, label: currentValue + ' (' + unit + ')' });
                  thisMonthItem['energy_category_id'] = energyCategoryId;
                  thisMonthItem['name'] = json['reporting_period_cost']['names'][index];
                  thisMonthItem['unit'] = json['reporting_period_cost']['units'][index];
                  thisMonthItem['subtotal'] =
                      json['reporting_period_cost']['values'][index][
                      json['reporting_period_cost']['values'][index].length - 1
                          ];
                  thisMonthItem['increment_rate'] =
                      parseFloat(json['reporting_period_cost']['increment_rates'][index] * 100).toFixed(2) + '%';
                  thisMonthItem['subtotal_per_unit_area'] =
                      json['space']['area'] > 0
                          ? parseFloat(thisMonthItem['subtotal'] / json['space']['area']).toFixed(3)
                          : 0.0;
                  thisMonthItem['subtotal_per_capita'] =
                      json['space']['number_of_occupants'] > 0
                          ? parseFloat(thisMonthItem['subtotal'] / json['space']['number_of_occupants']).toFixed(3)
                          : 0.0;

                  let inputItem =
                      json['reporting_period_input']['energy_category_ids'] &&
                      json['reporting_period_input']['energy_category_ids'][index] === energyCategoryId
                          ? thisMonthInputArr[index]
                          : thisMonthInputByEnergyCategoryId[energyCategoryId];
                  let inputSubtotal = inputItem?.subtotal;
                  let inputUnit = inputItem?.unit;
                  let costSubtotalValue = Number(thisMonthItem['subtotal']) || 0;
                  let inputSubtotalValue = Number(inputSubtotal) || 0;
                  thisMonthItem['comprehensive_unit_price'] =
                      inputSubtotalValue > 0 ? costSubtotalValue / inputSubtotalValue : 0;
                  thisMonthItem['comprehensive_unit_price_unit'] = inputUnit ? thisMonthItem['unit'] + '/' + inputUnit : thisMonthItem['unit'];

                  thisMonthCostArr.push(thisMonthItem);
                });
                setSpaceCostLineChartOptions(cost_names);
                setThisMonthCostCardSummaryList(thisMonthCostArr);

                let detailed_value_list = [];
                if (json['reporting_period_input']['timestamps'].length > 0) {
                  json['reporting_period_input']['timestamps'][0].forEach((currentTimestamp, timestampIndex) => {
                    let detailed_value = {};
                    detailed_value['id'] = timestampIndex;
                    detailed_value['startdatetime'] = currentTimestamp;
                    json['reporting_period_input']['values'].forEach((currentValue, energyCategoryIndex) => {
                      detailed_value['a' + energyCategoryIndex] = json['reporting_period_input']['values'][
                          energyCategoryIndex
                          ][timestampIndex].toFixed(2);
                    });
                    detailed_value_list.push(detailed_value);
                  });
                }

                let detailed_value = {};
                detailed_value['id'] = detailed_value_list.length;
                detailed_value['startdatetime'] = t('Subtotal');
                json['reporting_period_input']['subtotals'].forEach((currentValue, index) => {
                  detailed_value['a' + index] = currentValue.toFixed(2);
                });
                detailed_value_list.push(detailed_value);
                setTimeout(() => {
                  setDetailedDataTableData(detailed_value_list);
                }, 0);

                let detailed_column_list = [];
                detailed_column_list.push({
                  dataField: 'startdatetime',
                  text: t('Datetime'),
                  sort: true
                });
                json['reporting_period_input']['names'].forEach((currentValue, index) => {
                  let unit = json['reporting_period_cost']['units'][index];
                  detailed_column_list.push({
                    dataField: 'a' + index,
                    text: currentValue + ' (' + unit + ')',
                    sort: true
                  });
                });
                setDetailedDataTableColumns(detailed_column_list);

                let child_space_value_list = [];
                if (json['child_space_input']['child_space_names_array'].length > 0) {
                  json['child_space_input']['child_space_names_array'][0].forEach((currentSpaceName, spaceIndex) => {
                    let child_space_value = {};
                    child_space_value['id'] = spaceIndex;
                    child_space_value['name'] = currentSpaceName;
                    json['child_space_input']['energy_category_names'].forEach((currentValue, energyCategoryIndex) => {
                      child_space_value['a' + energyCategoryIndex] =
                          json['child_space_input']['subtotals_array'][energyCategoryIndex][spaceIndex];
                      child_space_value['b' + energyCategoryIndex] =
                          json['child_space_cost']['subtotals_array'][energyCategoryIndex][spaceIndex];
                    });
                    child_space_value_list.push(child_space_value);
                  });
                }

                setChildSpacesTableData(child_space_value_list);

                let child_space_column_list = [];
                child_space_column_list.push({
                  dataField: 'name',
                  text: t('Child Spaces'),
                  sort: true
                });
                json['child_space_input']['energy_category_names'].forEach((currentValue, index) => {
                  let unit = json['child_space_input']['units'][index];
                  child_space_column_list.push({
                    dataField: 'a' + index,
                    text: t('CATEGORY Consumption UNIT', { CATEGORY: currentValue, UNIT: '(' + unit + ')' }),
                    sort: true,
                    formatter: function(decimalValue) {
                      if (typeof decimalValue === 'number') {
                        return decimalValue.toFixed(2);
                      } else {
                        return null;
                      }
                    }
                  });
                });
                json['child_space_cost']['energy_category_names'].forEach((currentValue, index) => {
                  let unit = json['child_space_cost']['units'][index];
                  child_space_column_list.push({
                    dataField: 'b' + index,
                    text: t('CATEGORY Costs UNIT', { CATEGORY: currentValue, UNIT: '(' + unit + ')' }),
                    sort: true,
                    formatter: function(decimalValue) {
                      if (typeof decimalValue === 'number') {
                        return decimalValue.toFixed(2);
                      } else {
                        return null;
                      }
                    }
                  });
                });

                setChildSpacesTableColumns(child_space_column_list);
                setChildSpacesInputData(json['child_space_input']);
                setChildSpacesCostData(json['child_space_cost']);
                setMonthLabels(json['reporting_period_cost']['timestamps'][0]);
                setSensor(json['sensor']);
                setPointList(json['point']);
              }
            });
      }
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
    let is_logged_in = getCookieValue('is_logged_in');
    let user_name = getCookieValue('user_name');
    let user_display_name = getCookieValue('user_display_name');
    let user_uuid = getCookieValue('user_uuid');
    let token = getCookieValue('token');
    if (checkEmpty(is_logged_in) || checkEmpty(token) || checkEmpty(user_uuid) || !is_logged_in) {
      setRedirectUrl(`/authentication/basic/login`);
      setRedirect(true);
    } else {
      //update expires time of cookies
      createCookie('is_logged_in', true, settings.cookieExpireTime);
      createCookie('user_name', user_name, settings.cookieExpireTime);
      createCookie('user_display_name', user_display_name, settings.cookieExpireTime);
      createCookie('user_uuid', user_uuid, settings.cookieExpireTime);
      createCookie('token', token, settings.cookieExpireTime);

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



              let rootLongitude = null;
              let rootLatitude = null;


              if (json[0]['longitude'] !== undefined && json[0]['longitude'] !== null) {
                const lng = parseFloat(json[0]['longitude']);
                if (!isNaN(lng) && lng !== 0) {
                  rootLongitude = lng;
                }
              }
              if (json[0]['latitude'] !== undefined && json[0]['latitude'] !== null) {
                const lat = parseFloat(json[0]['latitude']);
                if (!isNaN(lat) && lat !== 0) {
                  rootLatitude = lat;
                }
              }

              if (!rootLongitude || !rootLatitude || isNaN(rootLongitude) || isNaN(rootLatitude)) {

                for (const childSpace of json[0]['children']) {
                  if (childSpace['latitude'] && childSpace['longitude']) {
                    const lat = parseFloat(childSpace['latitude']);
                    const lng = parseFloat(childSpace['longitude']);
                    if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
                      rootLongitude = lng;
                      rootLatitude = lat;

                      break;
                    }
                  }
                }
              }


              if (!rootLongitude || !rootLatitude || isNaN(rootLongitude) || isNaN(rootLatitude)) {

                rootLongitude = 116.397;
                rootLatitude = 39.908;
              }


              setRootLongitude(rootLongitude);
              setRootLatitude(rootLatitude);


              let geojsonData = [];


              if (json[0]['children']) {
                for (const childSpace of json[0]['children']) {

                  if (childSpace['latitude'] !== undefined && childSpace['latitude'] !== null &&
                      childSpace['longitude'] !== undefined && childSpace['longitude'] !== null) {
                    const lat = parseFloat(childSpace['latitude']);
                    const lng = parseFloat(childSpace['longitude']);


                    if (!isNaN(lat) && !isNaN(lng) && !(lat === 0 && lng === 0)) {
                      const feature = {
                        type: 'Feature',
                        geometry: {
                          type: 'Point',
                          coordinates: [lng, lat]
                        },
                        properties: {
                          title: childSpace['label'] || childSpace['name'] || ' ',
                          description: childSpace['description'] || '',
                          uuid: childSpace['uuid'] || '',
                          url: '/space/energycategory'
                        }
                      };
                      geojsonData.push(feature);

                    }
                  }
                }
              }

              setGeojson(geojsonData);
              setIsMapDataLoaded(true);
            } else {
              handleAPIError(json, setRedirect, setRedirectUrl, t, toast);
            }
          })
          .catch(err => {

          });
    }
  }, [setRedirect, setRedirectUrl, t]);

  const sensorEntries = Object.entries(sensor);

  return (
      <Fragment>
        <div className="card-deck">
          <Spinner color="primary" hidden={spinnerHidden} />
          {thisMonthInputCardSummaryList.map((cardSummaryItem, index) => (
              <CardSummary
                  key={cardSummaryItem['name'] + '-' + index}
                  rate={cardSummaryItem['increment_rate']}
                  title={t("This Month's Consumption CATEGORY VALUE UNIT", {
                    CATEGORY: cardSummaryItem['name'],
                    VALUE: null,
                    UNIT: '(' + cardSummaryItem['unit'] + ')'
                  })}
                  color="success"
                  footnote={t('Per Unit Area')}
                  footvalue={cardSummaryItem['subtotal_per_unit_area']}
                  footunit={'(' + cardSummaryItem['unit'] + '/m²)'}
                  secondfootnote={t('Per Capita')}
                  secondfootvalue={cardSummaryItem['subtotal_per_capita']}
                  secondfootunit={'(' + cardSummaryItem['unit'] + ')'}
              >
                {cardSummaryItem['subtotal'] && (
                    <CountUp
                        end={cardSummaryItem['subtotal']}
                        duration={2}
                        prefix=""
                        separator=","
                        decimal="."
                        decimals={0}
                    />
                )}
              </CardSummary>
          ))}
          {thisMonthCostCardSummaryList.map((cardSummaryItem, index) => (
              <CardSummary
                  key={cardSummaryItem['name'] + '-' + index}
                  rate={cardSummaryItem['increment_rate']}
                  title={t("This Month's Costs CATEGORY VALUE UNIT", {
                    CATEGORY: cardSummaryItem['name'],
                    VALUE: null,
                    UNIT: '(' + cardSummaryItem['unit'] + ')'
                  })}
                  color="success"
                  footnote={t('Per Unit Area')}
                  footvalue={cardSummaryItem['subtotal_per_unit_area']}
                  footunit={'(' + cardSummaryItem['unit'] + '/m²)'}
                  secondfootnote={t('Per Capita')}
                  secondfootvalue={cardSummaryItem['subtotal_per_capita']}
                  secondfootunit={'(' + cardSummaryItem['unit'] + ')'}
                  thirdfootnote={t('Comprehensive Unit Price')}
                  thirdfootvalue={cardSummaryItem['comprehensive_unit_price']}
                  thirdfootunit={
                    cardSummaryItem['comprehensive_unit_price_unit']
                        ? '(' + cardSummaryItem['comprehensive_unit_price_unit'] + ')'
                        : ''
                  }
                  thirdfootdecimals={3}
              >
                {cardSummaryItem['subtotal'] && (
                    <CountUp
                        end={cardSummaryItem['subtotal']}
                        duration={2}
                        prefix=""
                        separator=","
                        decimal="."
                        decimals={0}
                    />
                )}
              </CardSummary>
          ))}
          {thisMonthOutputCardSummaryList.map((cardSummaryItem, index) => (
              <CardSummary
                  key={cardSummaryItem['name'] + '-' + index}
                  rate={cardSummaryItem['increment_rate']}
                  title={t("This Month's Generation CATEGORY VALUE UNIT", {
                    CATEGORY: cardSummaryItem['name'],
                    VALUE: null,
                    UNIT: '(' + cardSummaryItem['unit'] + ')'
                  })}
                  color="success"
                  footnote={t('Per Unit Area')}
                  footvalue={cardSummaryItem['subtotal_per_unit_area']}
                  footunit={'(' + cardSummaryItem['unit'] + '/m²)'}
                  secondfootnote={t('Per Capita')}
                  secondfootvalue={cardSummaryItem['subtotal_per_capita']}
                  secondfootunit={'(' + cardSummaryItem['unit'] + ')'}
              >
                {cardSummaryItem['subtotal'] && (
                    <CountUp
                        end={cardSummaryItem['subtotal']}
                        duration={2}
                        prefix=""
                        separator=","
                        decimal="."
                        decimals={0}
                    />
                )}
              </CardSummary>
          ))}
        </div>
        <div className="card-deck">
          {settings.showTCEData ? (
              <CardSummary
                  rate={totalInTCE['increment_rate'] || ''}
                  title={t("This Month's Consumption CATEGORY VALUE UNIT", {
                    CATEGORY: t('Ton of Standard Coal'),
                    UNIT: '(TCE)'
                  })}
                  color="warning"
                  footnote={t('Per Unit Area')}
                  footvalue={totalInTCE['value_per_unit_area']}
                  footunit="(kgCE/m²)"
                  secondfootnote={t('Per Capita')}
                  secondfootvalue={totalInTCE['value_per_capita']}
                  secondfootunit="(kgCE)"
              >
                {totalInTCE['value'] && (
                    <CountUp end={totalInTCE['value']} duration={2} prefix="" separator="," decimal="." decimals={2} />
                )}
              </CardSummary>
          ) : (
              <></>
          )}
          <CardSummary
              rate={totalInTCO2E['increment_rate'] || ''}
              title={t("This Month's Consumption CATEGORY VALUE UNIT", {
                CATEGORY: t('Ton of Carbon Dioxide Emissions'),
                UNIT: '(TCO2E)'
              })}
              color="warning"
              footnote={t('Per Unit Area')}
              footvalue={totalInTCO2E['value_per_unit_area']}
              footunit="(kgCO2E/m²)"
              secondfootnote={t('Per Capita')}
              secondfootvalue={totalInTCO2E['value_per_capita']}
              secondfootunit="(kgCO2E)"
          >
            {totalInTCO2E['value'] && (
                <CountUp end={totalInTCO2E['value']} duration={2} prefix="" separator="," decimal="." decimals={2} />
            )}
          </CardSummary>
          <CardSummary
              rate={
                totalInTCE['value'] &&
                totalInTCE['value'] !== 0 &&
                totalInTCO2E['value'] &&
                totalInTCE['increment_rate'] &&
                totalInTCO2E['increment_rate']
                    ? (parseFloat(totalInTCO2E['increment_rate']) / parseFloat(totalInTCE['increment_rate'])).toFixed(2) + '%'
                    : ''
              }
              title={t("This Month's Consumption CATEGORY VALUE UNIT", {
                CATEGORY: t('Carbon Emissions Per Unit Of Energy Consumption'),
                UNIT: '(TCO2E/TCE)'
              })}
              color="warning"
              footnote={t('Per Unit Area')}
              footvalue={
                totalInTCE['value_per_unit_area'] &&
                totalInTCE['value_per_unit_area'] !== 0 &&
                totalInTCO2E['value_per_unit_area']
                    ? (totalInTCO2E['value_per_unit_area'] / totalInTCE['value_per_unit_area']).toFixed(3)
                    : '--'
              }
              footunit={t('(kgCO2E/kgCE/m²)')}
              secondfootnote={t('Per Capita')}
              secondfootvalue={
                totalInTCE['value_per_capita'] && totalInTCE['value_per_capita'] !== 0 && totalInTCO2E['value_per_capita']
                    ? (totalInTCO2E['value_per_capita'] / totalInTCE['value_per_capita']).toFixed(3)
                    : '--'
              }
              secondfootunit={t('(kgCO2E/kgCE)')}
          >
            {totalInTCE['value'] && totalInTCE['value'] !== 0 && totalInTCO2E['value'] ? (
                <CountUp
                    end={totalInTCO2E['value'] / totalInTCE['value']}
                    duration={2}
                    prefix=""
                    separator=","
                    decimal="."
                    decimals={3}
                />
            ) : (
                '--'
            )}
          </CardSummary>
        </div>
        <div className="card-deck">
          <BarChart
              labels={barLabels}
              data={lastYearBarList}
              compareData={thisYearBarList}
              title={t('The Same Period Last Year')}
              compareTitle={t('This Month')}
              footnote={t('Per Unit Area')}
              footunit={'/m²'}
          />
          <LineChart
              reportingTitle={t("This Year's Consumption CATEGORY VALUE UNIT", { CATEGORY: null, VALUE: null, UNIT: null })}
              baseTitle=""
              labels={spaceInputLineChartLabels}
              data={spaceInputLineChartData}
              options={spaceInputLineChartOptions}
          />
          <LineChart
              reportingTitle={t("This Year's Costs CATEGORY VALUE UNIT", { CATEGORY: null, VALUE: null, UNIT: null })}
              baseTitle=""
              labels={spaceCostLineChartLabels}
              data={spaceCostLineChartData}
              options={spaceCostLineChartOptions}
          />
        </div>
        {(settings.showOnlineMap || sensorEntries.length > 0) && (
            <>
              <div className="wrapper" />
              <div className="card-deck">
                {settings.showOnlineMap && (
                    <div className="mb-3 card" style={{ height: '400px' }}>
                      {isMapDataLoaded ? (
                          <CustomizeMapBox
                              Latitude={rootLatitude}
                              Longitude={rootLongitude}
                              Zoom={10}
                              Geojson={geojson}
                          />
                      ) : (
                          <div className="h-100 d-flex align-items-center justify-content-center">
                            <Spinner color="primary" />
                          </div>
                      )}
                    </div>
                )}
                {sensorEntries.map(([sensorKey, sensorValue], index) => (
                    <RealtimeSensor key={sensorKey || 'sensor-' + index} sensor={sensorValue} pointList={pointList} fullWidth={!settings.showOnlineMap} />
                ))}
              </div>
            </>
        )}
        <Row noGutters>
          <Col className="mb-3 pr-lg-2 mb-3">
            <SharePie data={timeOfUseShareData} title={t('Electricity Consumption by Time-Of-Use')} />
          </Col>
          <Col className="mb-3 pr-lg-2 mb-3">
            <SharePie data={costShareData} title={t('Costs by Energy Category')} />
          </Col>

          {settings.showTCEData ? (
              <Col className="mb-3 pr-lg-2 mb-3">
                <SharePie data={TCEShareData} title={t('Ton of Standard Coal by Energy Category')} />
              </Col>
          ) : (
              <></>
          )}

          <Col className="mb-3 pr-lg-2 mb-3">
            <SharePie data={TCO2EShareData} title={t('Ton of Carbon Dioxide Emissions by Energy Category')} />
          </Col>
        </Row>
        <ChartSpacesStackBar
            title={t('Child Spaces Data')}
            labels={monthLabels}
            inputData={childSpacesInputData}
            costData={childSpacesCostData}
            childSpaces={spaceInputLineChartOptions}
        />
      </Fragment>
  );
};

export default withTranslation()(withRedirect(Dashboard));