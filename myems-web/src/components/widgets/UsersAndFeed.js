import React from 'react';
import WidgetsSectionTitle from './WidgetsSectionTitle';
import { Row, Col } from 'reactstrap';
import Notifications from '../page/Notifications';
import Associations from '../page/Associations';
import InvitePeople from '../page/InvitePeople';
import People from '../page/People';
import FalconCardFooterLink from '../common/FalconCardFooterLink';
import ActiveUsers from '../dashboard-alt/ActiveUsers';
import users from '../../data/dashboard/users';
import ProfileBanner from '../profile/ProfileBanner';
import { EventDetailBanner } from '../page/EventDetail';
import { ActivityLog } from '../profile/ProfileContent';

const UsersAndFeed = () => {
  return (
    <>
      <WidgetsSectionTitle
        icon="user-friends"
        title="Users & Feed"
        subtitle="You can easily display your profile related content with Falcon's special cards."
        transform="shrink-3"
      />
      <Row noGutters className="my-3">
        <Col lg={6} className="pr-lg-2 mb-3 mb-lg-0">
          <Notifications items={4}>
            <FalconCardFooterLink title="All Notifications" to="pages/notifications" />
          </Notifications>
        </Col>
      </Row>
      <Row noGutters>
        <Col lg={7} className="pr-lg-2">
          <Associations />
          <People peoples={6} className="col-md-4 col-6 mb-2" />
        </Col>
        <Col lg={5} className="pl-lg-2 mt-3 mt-lg-0">
          <InvitePeople
            inputCol={12}
            btnCol={12}
            className="h-100"
            brClass="d-none"
            titleClass="fs-2"
            footerTitleClass="fs-1"
            isInputAutoFocus={false}
          />
        </Col>
      </Row>
      <Row noGutters className="my-3">
        <Col lg={4} className="pl-lg-2">
          <ActivityLog items={7} />
          <ActiveUsers users={users} />
        </Col>
      </Row>
      <ProfileBanner />
      <EventDetailBanner />
    </>
  );
};

export default UsersAndFeed;
