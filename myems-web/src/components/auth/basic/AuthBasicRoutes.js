import React from 'react';
import PropTypes from 'prop-types';
import { Redirect, Route, Switch, withRouter } from 'react-router-dom';
// import Login from './Login';
import Login from '../../MyEMS/auth/basic/Login';
// import Logout from './Logout';
import Logout from '../../MyEMS/auth/basic/Logout';
import LockScreen from './LockScreen';
import ChangePassword from '../../MyEMS/auth/basic/ChangePassword';

const AuthBasicRoutes = ({ match: { url } }) => (
  <Switch>
    <Route path={`${url}/login`} exact component={Login} />
    <Route path={`${url}/logout`} exact component={Logout} />
    <Route path={`${url}/lock-screen`} exact component={LockScreen} />
    <Route path={`${url}/change-password`} exact component={ChangePassword} />

    {/*Redirect*/}
    <Redirect to="/errors/404" />
  </Switch>
);

AuthBasicRoutes.propTypes = { match: PropTypes.object.isRequired };

export default withRouter(AuthBasicRoutes);
