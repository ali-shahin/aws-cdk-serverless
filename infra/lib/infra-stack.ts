import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import path from "path";

export interface InfraStackProps extends cdk.StackProps {
  stage: string;
}

export class InfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: InfraStackProps) {
    super(scope, id, props);

    cdk.Tags.of(this).add("Project", "serverless-inventory-app");
    cdk.Tags.of(this).add("stage", props?.stage || "dev");

    // step 1. create dynamodb & s3 for storage
    const table = new cdk.aws_dynamodb.Table(this, "InventoryTable", {
      tableName: "serverless-inventory-app",
      billingMode: cdk.aws_dynamodb.BillingMode.PAY_PER_REQUEST,
      partitionKey: {
        name: "itemId",
        type: cdk.aws_dynamodb.AttributeType.STRING,
      },
      removalPolicy:
        props?.stage === "dev"
          ? cdk.RemovalPolicy.DESTROY
          : cdk.RemovalPolicy.RETAIN,
    });

    const bucket = new cdk.aws_s3.Bucket(this, "InventoryBucket", {
      bucketName: "serverless-inventory-app-bucket",
      removalPolicy:
        props?.stage === "dev"
          ? cdk.RemovalPolicy.DESTROY
          : cdk.RemovalPolicy.RETAIN,
    });

    // step 2. create lambda function
    const rootPath = path.join(__dirname, "../../");
    console.log(rootPath);

    const apiLambda = new cdk.aws_lambda.Function(this, "InventoryFunction", {
      runtime: cdk.aws_lambda.Runtime.NODEJS_22_X,
      code: cdk.aws_lambda.Code.fromAsset(path.join(rootPath, "services/api")),
      handler: "index.handler",
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      environment: {
        TABLE_NAME: table.tableName,
        BUCKET_NAME: bucket.bucketName,
      },
    });

    table.grantReadWriteData(apiLambda);
    bucket.grantReadWrite(apiLambda);

    // step 3. create api gateway
    const api = new cdk.aws_apigateway.LambdaRestApi(this, "InventoryApi", {
      handler: apiLambda,
      proxy: false,
      restApiName: "serverless-inventory-app",
      deployOptions: {
        stageName: props?.stage || "dev",
      },
    });

    // create api routes
    const health = api.root.addResource("health");
    health.addMethod("GET");

    const items = api.root.addResource("items");
    items.addMethod("GET");
    items.addMethod("POST");

    const item = items.addResource("{id}");
    item.addMethod("GET");
    item.addMethod("PUT");
    item.addMethod("DELETE");

    new cdk.CfnOutput(this, "ApiEndpoint", {
      value: api.url,
    });

    // step 4. create monitoring
    const dashboard = new cdk.aws_cloudwatch.Dashboard(
      this,
      "InventoryDashboard",
      {
        dashboardName: "serverless-inventory-app",
      }
    );
    dashboard.applyRemovalPolicy(
      props?.stage === "dev"
        ? cdk.RemovalPolicy.DESTROY
        : cdk.RemovalPolicy.RETAIN
    );

    const dynamdbWidget = new cdk.aws_cloudwatch.GraphWidget({
      title: "DynamoDB",
      left: [table.metricConsumedWriteCapacityUnits()],
      right: [table.metricConsumedReadCapacityUnits()],
      statistic: cdk.aws_cloudwatch.Stats.SUM,
      period: cdk.Duration.minutes(5),
    });

    const apiWidget = new cdk.aws_cloudwatch.GraphWidget({
      title: "API Gateway",
      left: [api.metricServerError()],
      right: [api.metricClientError()],
      statistic: cdk.aws_cloudwatch.Stats.SUM,
      period: cdk.Duration.minutes(5),
    });

    dashboard.addWidgets(dynamdbWidget);
    dashboard.addWidgets(apiWidget);
  }
}
