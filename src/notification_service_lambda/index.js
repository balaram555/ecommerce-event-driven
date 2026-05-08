exports.handler = async (event) => {

    console.log("Notification Received");

    for (const record of event.Records) {

        const message = JSON.parse(record.Sns.Message);

        console.log(
            `Order ${message.order_id} updated to ${message.new_status}`
        );
    }
};