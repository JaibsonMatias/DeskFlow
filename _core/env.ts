const localDevEnabled = process.env.LOCAL_DEV_AUTH !== "false" && process.env.NODE_ENV !== "production";

export const ENV = {
  ownerOpenId: localDevEnabled && process.env.NODE_ENV !== "production"
    ? "deskflow-local-dev"
    : process.env.OWNER_OPEN_ID ?? "",
};
