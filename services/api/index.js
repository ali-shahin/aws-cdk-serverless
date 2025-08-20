const AWS = require("aws-sdk");

const dynamo = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = process.env.TABLE_NAME;

if (!TABLE_NAME) {
    throw new Error("TABLE_NAME environment variable not set");
}

exports.handler = async (event, context) => {
    let body;
    let statusCode = 200;
    const headers = {
        "Content-Type": "application/json"
    };
    console.log('event: ' + JSON.stringify(event));

    const httpMethod = event.httpMethod;
    const path = event.resource;

    try {
        const params = {
            TableName: TABLE_NAME,
        };

        switch (path) {
            case "/items/{id}":
                params.Key = { itemId: event.pathParameters.id };
                console.log('params: ' + JSON.stringify(params));
                switch (httpMethod) {
                    case "GET":
                        body = await dynamo.get(params).promise();
                        break;
                    case "DELETE":
                        body = await dynamo.delete(params).promise();
                        break;
                    default:
                        throw new Error(`Unsupported route: "${event.httpMethod} ${event.path}"`);
                }
                break;

            case "/items":
                switch (httpMethod) {
                    case "GET":
                        body = await dynamo.scan(params).promise();
                        break;
                    case "POST":
                        const data = JSON.parse(event.body);
                        params.Item = {
                            itemId: data.id,
                            name: data.name,
                            description: data.description,
                            price: data.price,
                            quantity: data.quantity,
                        };
                        body = await dynamo.put(params).promise();
                        break;
                    default:
                        throw new Error(`Unsupported route: "${event.httpMethod} ${event.path}"`);
                }
                break;
            case "/health":
                body = "OK";
                break;

            default:
                throw new Error(`Unsupported route: "${event.httpMethod} ${event.path}"`);
        }
    } catch (err) {
        statusCode = 400;
        body = err.message;
    } finally {
        body = JSON.stringify(body);
    }

    return {
        statusCode,
        body,
        headers
    };
};
