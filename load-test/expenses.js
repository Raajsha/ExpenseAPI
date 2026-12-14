
import 'dotenv/config';
import autocannon from 'autocannon';

const BASE_URL = `http://localhost:${process.env.PORT || 5000}`;

const runLoadTest = async () => {
    try {
        // Log in to obtain a valid JWT.
        const loginResponse = await fetch(`${BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: 'raj@example.com',
                password: 'Raj@12345'
            })
        });

        const loginData = await loginResponse.json();

        if (!loginResponse.ok || !loginData.token) {
            throw new Error('Could not authenticate the load test user');
        }

        console.log('Authentication successful.');
        console.log('Starting load test...\n');

        // Run the load test.
        const result = await new Promise((resolve, reject) => {
            autocannon(
                {
                    url: `${BASE_URL}/api/expenses`,
                    connections: 10,
                    duration: 10,
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${loginData.token}`
                    }
                },
                (error, result) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve(result);
                    }
                }
            );
        });

        console.log('\nLOAD TEST RESULTS');
        console.log('-----------------------------');
        console.log(`Requests per second: ${result.requests.average}`);
        console.log(`Average latency: ${result.latency.average} ms`);
        console.log(`Total requests: ${result.requests.total}`);
        console.log(`Successful responses: ${result['2xx']}`);
        console.log(`Non-2xx responses: ${result.non2xx}`);
        console.log(`Errors: ${result.errors}`);
        console.log(`Timeouts: ${result.timeouts}`);
        console.log('-----------------------------');

    } catch (error) {
        console.error('Load test failed:', error.message);
        process.exitCode = 1;
    }
};

runLoadTest();
