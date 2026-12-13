
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Navigate } from "react-router-dom";
import httpStatus from "http-status";
import server from "../environment/server.js";

const withAuth = (WrappedComponent) => {

    return function ProtectedComponent(props) {

        const [status, setStatus] = useState("loading");

        useEffect(() => {

            const verifyUser = async () => {

                const token = localStorage.getItem("token");

                if (!token) {
                    setStatus("unauthenticated");
                    return;
                }

                try {
                    await axios.get(`${server}/api/v1/users/verify`, {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    });

                    setStatus("authenticated");

                } catch (error) {

                    if (error.response?.status === httpStatus.UNAUTHORIZED) {
                        localStorage.removeItem("token");
                        setStatus("unauthenticated");
                    } else {
                        setStatus("error");
                    }
                }
            };

            verifyUser();

        }, []);

        if (status === "loading") {
            return <h2>Verifying authentication...</h2>;
        }

        if (status === "unauthenticated") {
            return <Navigate to="/auth" replace />;
        }

        if (status === "error") {
            return <h2>Unable to verify authentication. Please try again.</h2>;
        }

        return <WrappedComponent {...props} />;
    };
};

export default withAuth;




/*


import React from "react";
import { Navigate } from "react-router-dom";

const withAuth = (WrappedComponent) => {

    return function ProtectedComponent(props) {

        const token = localStorage.getItem("token");

        if (!token) {
            return <Navigate to="/auth" replace />;
        }

        return <WrappedComponent {...props} />;
    };
};

export default withAuth;

*/