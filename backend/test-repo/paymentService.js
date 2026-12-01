const { updateOrder } = require("./orderService");

function processPayment() {
    updateOrder();
}

function refundPayment() {
    console.log("Payment refunded");
}

module.exports = {
    processPayment,
    refundPayment
};