import React from 'react';

import WidgetsSectionTitle from './WidgetsSectionTitle';
import { Row, Col } from 'reactstrap';
import WeeklySales from '../dashboard-alt/WeeklySales';
import TotalOrder from '../dashboard-alt/TotalOrder';
import MarketShare from '../dashboard-alt/MarketShare';
import weeklySales from '../../data/dashboard/weeklySales';
import totalOrder from '../../data/dashboard/totalOrder';
import marketShare from '../../data/dashboard/marketShare';
import BandwidthSaved from '../dashboard-alt/BandwidthSaved';
import TopProducts from '../dashboard-alt/TopProducts';
import StorageStatus from '../dashboard-alt/StorageStatus';
import topProducts, { productColors } from '../../data/dashboard/topProducts';
import storageStatus from '../../data/dashboard/storageStatus';
import TotalSales from '../dashboard-alt/TotalSales';

const NumberStatsAndCharts = () => (
  <>
    <WidgetsSectionTitle
      title="Number Stats & Charts"
      subtitle="You can easily show your stats content by using these cards."
      className="mb-4 mt-3"
      icon="percentage"
    />
    <Row noGutters>
      <Col md={6} lg={4} xl={6} className="col-xxl-4 mb-3 pr-md-2">
        <WeeklySales data={weeklySales} />
      </Col>
      <Col md={6} lg={4} xl={6} className="col-xxl-4 mb-3 pl-md-2 pr-lg-2 pr-xl-0 pr-xxl-2">
        <TotalOrder data={totalOrder} />
      </Col>
      <Col md={6} lg={4} xl={6} className="col-xxl-4 pl-lg-2 pl-xl-0 pl-xxl-2 pr-xl-2 pr-xxl-0 mb-3">
        <MarketShare data={marketShare} />
      </Col>
    </Row>
    <Row noGutters>
      <Col lg={4} className="pr-lg-2 mb-3">
        <BandwidthSaved total={38.44} saved={35.75} />
      </Col>
      <Col lg={8} className="pl-lg-2 mb-3">
        <StorageStatus data={storageStatus} />
      </Col>
    </Row>
    <Row noGutters>
      <Col lg={7} xl={8} className="pl-lg-2">
        <TopProducts data={topProducts} colors={productColors} className="mb-3" />
        <TotalSales />
      </Col>
    </Row>
  </>
);

export default NumberStatsAndCharts;
