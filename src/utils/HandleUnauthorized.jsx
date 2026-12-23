import { removeAdminFcmToken } from './firebase';

const HandleUnauthorized = (result, logoutUser, navigate) => {
    const unauthorizedMessages = [
        "Unauthorized, Token Not Get",
        "Unauthorized, Token does not match",
        "Token expired, please log in again",
        "Invalid token, please log in again",
        "Unauthorized HTTP, Token not provided",
        "Unauthorized",
    ];

    if (unauthorizedMessages.includes(result?.message) || result?.authExpired === true) {
        console.log("Unauthorized / Token expired. Cleaning FCM and redirecting to Signin...");
        try {
            removeAdminFcmToken();
        } catch { /* ignore */ }
        logoutUser();
        navigate("/Signin");
        return true;

    }
    return false;
};

export default HandleUnauthorized;