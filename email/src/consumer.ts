// In this file we will consume the messages created at user service
import amqp from "amqplib"
import nodemailer from "nodemailer"
import dotenv from "dotenv"

dotenv.config();

export const startSendOtpConsumer = async () => {
    try {
        const connection = await amqp.connect({
            protocol: "amqp",
            hostname: process.env.RABBITMQ_HOSTNAME,
            port: 5672,
            username: process.env.RABBITMQ_USERNAME,
            password: process.env.RABBITMQ_PASSWORD
        }); // created a connection next create a channel 

        const channel = await connection.createChannel();

        const queueName = "send-otp"
        await channel.assertQueue(queueName, { durable: true });
        console.log("✅ RabbitMQ connected + service listening for mails");

        channel.consume(queueName, async (msg) => {
            if (msg) {
                try {
                    const { to, subject, body } = JSON.parse(msg.content.toString());

                    const transpoter = nodemailer.createTransport({
                        host: "smtp.gmail.com",
                        port: 465,
                        auth: {
                            user: process.env.NODEMAILER_USER,
                            pass: process.env.NODEMAILER_PASSWORD
                        }
                    });

                    // now we use this transporter to send the mail

                    await transpoter.sendMail({
                        from: "Txt_ME",
                        to,
                        subject,
                        text: body
                    })

                    console.log(`Otp send successfully to ${to}`);
                    channel.ack(msg);

                } catch (error) {
                    console.log("❌ Failed to send OTP", error);

                }
            }
        })

    } catch (error) {
        console.log("❌ error occured during connection", error);

    }
}


