import amqp from "amqplib"

//  create a variable for a channel

let channel : amqp.Channel;

export const connectRabbitMQ = async () => {
    
    try { 
        const connection = await amqp.connect({
            protocol:"amqp",
            hostname:process.env.RABBITMQ_HOSTNAME,
            port: 5672 ,
            username:process.env.RABBITMQ_USERNAME,
            password:process.env.RABBITMQ_PASSWORD
        }); // created a connection next create a channel

        channel = await connection.createChannel();
        console.log("✅ RabbitMQ channel created and successfully connected...");
        
        
    } catch (error) {
        console.log("error occured during rabbitmq connection:",error);   
    }
}

export const publichToQueue = async (queueName:string,message:any) => {
    
    if (!channel) {
        console.log("❌ RabbitMQ not initialised!!!");   
    }
    await channel.assertQueue( queueName ,{
        durable :true
    });

    channel.sendToQueue(queueName , Buffer.from(JSON.stringify(message)),{
        persistent:true
    });
}