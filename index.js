const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionsBitField } = require('discord.js');
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });

const BATO_CONFIG = {
    TOKEN: "ضع_التوكن_هنا",
    CATEGORY_ID: "ضع_اي_دي_قسم_التكتات", // المكان الذي ستفتح فيه التكتات
    LOG_CHANNEL: "ضع_اي_دي_قناة_التقديمات"
};

client.on('ready', () => console.log(`[BATO SYSTEM] النظام يعمل!`));

// أمر إنشاء زر فتح التكت
client.on('messageCreate', async (message) => {
    if (message.content === '!apply') {
        const embed = new EmbedBuilder()
            .setTitle('نظام التقديمات الذكي')
            .setDescription('اضغط على الزر بالأسفل لفتح تكت وتقديم طلبك.')
            .setColor('#2F3136');
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('open_ticket').setLabel('فتح تقديم').setStyle(ButtonStyle.Primary).setEmoji('📩')
        );
        message.channel.send({ embeds: [embed], components: [row] });
    }
});

// منطق التكت والأسئلة المتسلسلة
client.on('interactionCreate', async (interaction) => {
    if (!interaction.isButton()) return;

    if (interaction.customId === 'open_ticket') {
        const channel = await interaction.guild.channels.create({
            name: `apply-${interaction.user.username}`,
            type: ChannelType.GuildText,
            parent: BATO_CONFIG.CATEGORY_ID,
            permissionOverwrites: [
                { id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
                { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }
            ]
        });

        interaction.reply({ content: `تم فتح التكت الخاص بك: ${channel}`, ephemeral: true });

        const questions = ["ما هو اسمك؟", "كم عمرك؟", "ما هو بلدك؟", "ما هي خبراتك؟", "بماذا ستفيدنا؟"];
        const answers = [];

        for (const question of questions) {
            await channel.send(question);
            const collected = await channel.awaitMessages({ filter: m => m.author.id === interaction.user.id, max: 1, time: 60000 });
            if (!collected.size) return channel.send("انتهى الوقت، سيتم إغلاق التكت.");
            answers.push(collected.first().content);
        }

        // إرسال النتيجة للإدارة
        const logChannel = interaction.guild.channels.cache.get(BATO_CONFIG.LOG_CHANNEL);
        const embed = new EmbedBuilder()
            .setTitle('طلب جديد مكتمل')
            .addFields(
                { name: 'المتقدم', value: interaction.user.toString() },
                { name: 'الاسم', value: answers[0] },
                { name: 'العمر', value: answers[1] },
                { name: 'البلد', value: answers[2] },
                { name: 'الخبرات', value: answers[3] },
                { name: 'الفائدة', value: answers[4] }
            );
        
        logChannel.send({ embeds: [embed] });
        channel.send("تم إرسال طلبك للإدارة، شكراً لك!");
    }
});

client.login(BATO_CONFIG.TOKEN);
