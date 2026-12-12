# Insurance Policy Management API

Node.js and MongoDB application for insurance data import, policy search, policy aggregation, CPU monitoring and scheduled message insertion.

## 1. Setup and run
Requirements: Node.js, npm, MongoDB (local or Atlas), and Postman.

Create an `uploads` directory in the project root if it does not already exist.

Start the server with PM2:
    npm run start:pm2

For development, use `npm start`.( for Testing also)

## Test the APIs in Postman

### Upload CSV/XLSX 
- Method: POST
- URL: `http://localhost:5000/upload`
- Body: form-data
- Key: `file` (type: File)
- Value: Select the CSV or XLSX dataset provided with the assessment.

Click on Send. The worker thread processes the file using bulk database operations. Check the response for `totalRecords`, `successCount`, `failedCount` and execution time. For the supplied 1,198-row CSV, expect 1,198 successful rows and zero failures if the import succeeds.

### Search policy by username 

- Method: POST
- URL: `http://localhost:5000/getPolicyByUserName`
- Body: raw → JSON

```json
{
  "username": "John"
}
```

### Aggregate policies by user 

- Method: GET
- URL: `http://localhost:5000/getAggregatedPoliciesByUser`
- No request body required.


### CPU monitoring and automatic restart 

CPU utilization is checked every second using `process.cpuUsage()`. The threshold is 70% of one logical CPU core, including worker threads.

```bash
npx pm2 logs insurance-policy-api
npx pm2 status
```

### Schedule a message 

- Method: POST
- URL: `http://localhost:5000/scheduleMessage`
- Body: raw → JSON

```json
{
  "message": "Test scheduled message",
  "day": "2027-01-15",
  "time": "17:31:00"
}
```


