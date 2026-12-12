  
  exports.configurations={
  Application: {
    host: "0.0.0.0",
    port: 5000,
  },


    timeOut: 120000,
    // timeOut: 1200000, // 20 minutes
     //Error Log
    errorLogId: "file",

    logger: {
    uploadFileLogger: "UPLOAD FILE API HAS BEEN HIT",
    getAggregatedPoliciesByUserLogger:"GET AGGREGATED POLICY BY USER API HAS BEEN HIT",
    scheduleMessage:"SCHEDULE MESSAGE API HAS BEEN HIT",
    getPolicyByUserNameLogger:"GET POLICY BY USERNAME API HAS BEEN HIT"}
  }
