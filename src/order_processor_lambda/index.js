const AWS = require('aws-sdk');
const { Client } = require('pg');
const { v4: uuidv4 } = require('uuid');

const sqs = new AWS.SQS({
    endpoint: 'http://host.docker.internal:4566',
    region: 'us-east-1',
    accessKeyId: 'test',
    secretAccessKey: 'test'
});

exports.handler = async (event) => {

    const body = event.body ? JSON.parse(event.body) : {};

    const { user_id, product_id, quantity } = body;

    if (!user_id || !product_id || !quantity) {
        return {
            statusCode: 400,
            body: JSON.stringify({
                message: "Invalid input"
            })
        };
    }

    const orderId = uuidv4();

    const client = new Client({
        host: 'postgres',
        user: 'admin',
        password: 'admin',
        database: 'ordersdb',
        port: 5432
    });

    await client.connect();

    await client.query(
        `CREATE TABLE IF NOT EXISTS orders (
            id VARCHAR(255) PRIMARY KEY,
            user_id VARCHAR(255) NOT NULL,
            product_id VARCHAR(255) NOT NULL,
            quantity INTEGER NOT NULL,
            status VARCHAR(50) DEFAULT 'PENDING',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`
    );

    await client.query(
        `INSERT INTO orders(id,user_id,product_id,quantity,status)
         VALUES($1,$2,$3,$4,$5)`,
        [orderId, user_id, product_id, quantity, 'PENDING']
    );

    await client.end();

    await sqs.sendMessage({
        QueueUrl: 'http://host.docker.internal:4566/000000000000/OrderProcessingQueue',
        MessageBody: JSON.stringify({
            order_id: orderId
        })
    }).promise();

    return {
        statusCode: 202,
        body: JSON.stringify({
            order_id: orderId
        })
    };
};