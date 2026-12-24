const CheckToken = (token, logoutUser, navigate) => {
    const tokenname = import.meta.env.VITE_AdminTOKEN_NAME || "wesoftadmin_token";
    const activeToken = token || localStorage.getItem(tokenname);

    if (!activeToken) {
        logoutUser?.({ localOnly: true });
        navigate("/Signin");
        return false;
    }
    return true;
};

export default CheckToken;