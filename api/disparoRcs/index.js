const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

module.exports = async function (context, req) {
    // Pegando os dados enviados pelo nosso HTML
    const { phones, text, imageUrl, type } = req.body;

    if (!phones || phones.length === 0 || !text) {
        context.res = { status: 400, body: "Telefones e texto são obrigatórios." };
        return;
    }

    // O Token da Blip deve ficar nas variáveis de ambiente do Azure (Configuration > Application settings)
    const BLIP_TOKEN = process.env.BLIP_AUTH_TOKEN || "Key cm90ZWFkb3JyY3MxOnlEeWpteFVRRWt2a3FwUGNKZXcz";

    // Formatando a lista de audiência garantindo o + na frente
    const audiences = phones.map(phone => {
        // Remove tudo que não for número e garante o + no início
        const cleanPhone = phone.replace(/\D/g, '');
        return { recipient: `+${cleanPhone}` };
    });

    // Montando o conteúdo da mensagem (messageContent) em formato String (exigência da API)
    let cardContent = {
        title: "Demonstração RCS",
        description: text
    };

    // Se for texto + imagem e tiver URL, adiciona o bloco de media
    if (type === "text_image" && imageUrl) {
        cardContent.media = {
            height: "TALL",
            contentInfo: {
                fileUrl: imageUrl,
                forceRefresh: false
            }
        };
    }

    const messageContentObj = {
        richCard: {
            standaloneCard: {
                cardOrientation: "VERTICAL",
                cardContent: cardContent
            }
        }
    };

    // Montando o Payload principal da Blip
    const blipPayload = {
        id: uuidv4(), // Gera um ID único para a requisição
        to: "postmaster@activecampaign.msging.net",
        method: "set",
        uri: "/campaign/full",
        type: "application/vnd.iris.activecampaign.full-campaign+json",
        resource: {
            campaign: {
                name: `Demo_RCS_${Date.now()}`,
                campaignType: "Batch",
                masterstate: "masterstate@msging.net",
                channelType: "GoogleRcs",
                sourceApplication: "DemoWeb"
            },
            audiences: audiences,
            message: {
                messageContent: JSON.stringify(messageContentObj),
                channelType: "GoogleRcs"
            }
        }
    };

    try {
        // Disparando para a API da Blip
        const response = await axios.post('https://smartlabcda.http.msging.net/commands', blipPayload, {
            headers: {
                'Authorization': BLIP_TOKEN,
                'Content-Type': 'application/json'
            }
        });

        context.res = {
            status: 200,
            body: { success: true, message: "Campanha disparada com sucesso!", data: response.data }
        };
    } catch (error) {
        context.log.error("Erro no disparo:", error.response ? error.response.data : error.message);
        context.res = {
            status: 500,
            body: { success: false, error: "Erro ao comunicar com a Blip" }
        };
    }
};